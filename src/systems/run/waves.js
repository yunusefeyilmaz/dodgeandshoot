import { state, W, H, rnd, toast } from '../../core/state.js';
import { make, addPart } from '../../core/entity.js';
import { SCRIPTS } from '../boss/bossScripts.js';
import { stat } from '../../core/stats.js';
import { ENEMIES, BOSSES, SPAWN_TABLE, MINIBOSSES } from '../../data/enemies.js';
import { ABILITIES } from '../../data/abilities.js';
import { BAL, tempoAt } from '../../data/balance.js';
import { onWaveStart } from './tracking.js';
import { onWaveEnd } from './pois.js';
import { startObjective, endObjective } from './objectives.js';
import { waveQuests } from './sideQuests.js';
import { onVictory } from '../meta/campaign.js';

export const BOSS_EVERY = 5,
  SÜRÜ_EVERY = 3;
export const isBossWave = (n) => n % BOSS_EVERY === 0;
export const isSwarmWave = (n) => n % SÜRÜ_EVERY === 0;
const BY_NAME = Object.fromEntries(BOSSES.map((b) => [b.name, b]));
export function bossFor(n) {
  // haritanın boss listesi: her 5 turda bir; liste bitince başa döner (+%75)
  const L =
      state.map && state.map.bosses
        ? state.map.bosses.map((x) => BY_NAME[x]).filter(Boolean)
        : BOSSES,
    i = n / BOSS_EVERY - 1;
  return { def: L[i % L.length], power: 1 + Math.floor(i / L.length) * 0.75 };
}

function spawnPos(boss, ang) {
  const p = state.player,
    v = state.view,
    ok = (x, y) => x > 20 && x < W - 20 && y > 20 && y < H - 20;
  // sıradan düşman: görüş alanının HEMEN dışında doğar (o yöndeki ekran kenarı + 30..90 px), böylece
  // dikey yönde de ekrana yakın gelir; boss uzakta doğar (giriş anı görünsün)
  const d = (a) => {
    if (boss) return Math.max(v.w, v.h) * 0.75 + 200;
    const c = Math.abs(Math.cos(a)) || 1e-6,
      s = Math.abs(Math.sin(a)) || 1e-6;
    return Math.min(v.w / 2 / c, v.h / 2 / s) + 30 + rnd(0, 60);
  };
  let x, y;
  if (ang !== undefined) {
    x = p.x + Math.cos(ang) * d(ang);
    y = p.y + Math.sin(ang) * d(ang);
  } else
    for (let i = 0; i < 12; i++) {
      const a = rnd(0, 6.28),
        r = d(a);
      x = p.x + Math.cos(a) * r;
      y = p.y + Math.sin(a) * r;
      if (ok(x, y)) break;
    }
  return {
    x: Math.min(W - 20, Math.max(20, x)),
    y: Math.min(H - 20, Math.max(20, y)),
  };
}
const pickType = (n) => {
  const L = ((state.map && state.map.spawn) || SPAWN_TABLE).filter(
    (r) => n >= r[1] && !(r[3] && n > r[3]), // [tür, ilk tur, ağırlık, (son tur)]
  );
  let x = Math.random() * L.reduce((s, r) => s + r[2], 0);
  for (const r of L) if ((x -= r[2]) <= 0) return ENEMIES[r[0]];
  return ENEMIES.grunt;
};

function spawn(def, power = 1, ang, at, elite = false, extra) {
  const n = state.wave.n,
    sp = at || spawnPos(def.boss, ang),
    boss = !!def.boss;
  const ad = state.adapt || 1,
    adD = (1 + (ad - 1) * BAL.adaptDmg) * (state.adaptD || 1),
    sc = (1 + n * BAL.enemyDmgPerWave + n * n * BAL.enemyDmgQuad) * adD,
    stats = {};
  for (const k in def.stats || {})
    stats[k] = def.stats[k] * (k === 'ad' || k === 'ap' ? sc * power : 1); // düşmanlar da oyuncuyla aynı statlara sahip
  stats.armorPen = Math.min(
    BAL.enemyPenMax,
    (stats.armorPen || 0) + n * BAL.enemyPenPerWave,
  );
  stats.magicPen = Math.min(
    BAL.enemyPenMax,
    (stats.magicPen || 0) + n * BAL.enemyPenPerWave,
  );
  stats.lethality = (stats.lethality || 0) + n * BAL.enemyLethPerWave; // geç oyunda oyuncunun zırh yığması tehdidi sıfırlamasın
  const df = state.map ? state.map.diff : 1,
    hp =
      df *
      (boss ? Math.pow(state.adapt || 1, 0.3) : state.adapt || 1) *
      def.hp *
      (boss
        ? BAL.bossHp *
          (1 +
            n * BAL.bossHpPerWave +
            n * n * BAL.bossHpQuad +
            n * n * n * BAL.bossHpCube)
        : BAL.enemyHp *
          (1 +
            n * BAL.enemyHpPerWave +
            n * n * BAL.enemyHpQuad +
            n * n * n * BAL.enemyHpCube) *
          (def.mini ? BAL.miniHp : 1)) *
      (boss && n > 20 ? 1 + (n - 20) * BAL.bossLateHp : 1) * // 20. turdan sonraki bosslar belirgin daha dayanıklı
      power *
      (elite ? 2.5 : 1) *
      (state.curse && state.curse.waves > 0 ? 1.25 : 1) *
      state.mut.enemyHp *
      (1 + 0.15 * state.heat);
  const e = make({
    team: 'e',
    x: sp.x,
    y: sp.y,
    r: def.r * (elite ? 1.25 : 1),
    col: def.col,
    shape: def.shape,
    spriteId: def.id, // ileride sprite/animasyon anahtarı (data/enemies.js, data/bosses.js id'leri; çizim: src/render/entities.js)
    xp: def.xp * (elite ? 3 : 1),
    coin: Math.ceil(def.coin * (1 + n * 0.1) * power * (elite ? 3 : 1)),
    base: {
      speed: def.speed * (elite ? 1.1 : 1) * state.mut.enemySpeed,
      armor:
        ((def.armor || 0) * (1 + n * 0.03) + n * BAL.armorPerWave) *
        power *
        (elite ? 1.3 : 1),
      mr: ((def.armor || 0) * 0.5 * (1 + n * 0.03) + n * BAL.mrPerWave) * power,
      kbResist: def.kbResist || 0,
      ...stats,
      damage:
        (1 + n * BAL.enemyDmgPerWave + n * n * BAL.enemyDmgQuad) *
        adD *
        (1 + 0.1 * state.heat) *
        (1 + (df - 1) * 0.6) *
        power *
        (boss ? BAL.bossDmg * (BAL.bossDmgEarly[n / BOSS_EVERY - 1] ?? 1) : 1) *
        (elite ? 1.25 : 1),
    },
  });
  e.hpMax = e.hp = hp;
  e.keep = def.keep;
  e.boss = boss;
  e.name = (elite ? 'Elit ' : '') + (def.name || '?');
  e.elite = elite;
  e.contact = def.contact;
  e.res = { ...(def.res || {}) };
  e.mini = !!def.mini;
  e.dropId = def.drop;
  e.arena = def.arena;
  e.absorb = def.absorb;
  if (def.absorb && boss)
    toast(
      'Bu boss ' +
        def.absorb
          .map(
            (x) =>
              ({
                Fire: 'ateşi',
                Ice: 'buzu',
                Poison: 'zehri',
                Lightning: 'yıldırımı',
              })[x] || x,
          )
          .join(', ') +
        ' emer (can yeniler)! O yetenekleri kapat (yetenek ikonuna tıkla).',
    );
  e.deathBlast = def.deathBlast;
  e.dr = Math.min(0.8, (def.dr || 0) + (elite ? 0.1 : 0));
  e.dodge = def.dodge;
  e.pat = def.pat; // saldırı kalıpları (boss/patterns.js)
  e.patCrimson = def.patCrimson; // Itsugo yeniden doğunca
  e.react = def.react; // mini boss tepkisi ve imza hamlesi (boss/patterns.js miniTick)
  e.sig = def.sig;
  e.flee = def.flee; // yaklaşınca ışınlanıp kaçar (boss/patterns.js)
  e.face = Math.atan2(state.player.y - sp.y, state.player.x - sp.x);
  e.turn = boss ? 1.6 : 3;
  def.abilities.forEach((id) => {
    e.abilities.push(ABILITIES[id]);
    e.cd[id] = rnd(0.5, ABILITIES[id].cooldown);
  });
  (def.orbit || []).forEach((o) =>
    e.orbits.push({
      ...o,
      tags: ['Orbit'],
      pos: [],
      hit: new Map(),
      a: rnd(0, 6),
    }),
  );
  (def.parts || []).forEach((pt) => addPart(e, pt));
  const sk = def.script || (boss ? 'generic' : undefined);
  e.script = sk;
  const S = sk && SCRIPTS[sk];
  e.custom = !!(S && S.custom);
  if (boss) e.bossName = def.name; // kayıt adı sabit kalır (Itsugo yeniden doğunca görünen ad değişir)
  if (extra) {
    e.group = extra.group;
    e.groupN = extra.groupN;
    e.bossName = extra.bossName;
  }
  if (S && S.init) S.init(e);
  state.ents.push(e);
  return e;
}
state.spawnAt = (id, x, y, elite) =>
  spawn(
    ENEMIES[id],
    1,
    undefined,
    {
      x: Math.min(W - 20, Math.max(20, x)),
      y: Math.min(H - 20, Math.max(20, y)),
    },
    !!elite,
  );

// UYARLANABİLİR ZORLUK — iki yönlü, yumuşak (ayarlar: data/balance.js adapt*).
// Ölçüt: TEK ATMA ORANI (tek hasar anında ölen sıradan düşmanların payı). Hedef ilerledikçe düşer:
// erken turlarda çoğu düşmanı tek atmak normal, geç oyunda daha az. Oran hedefin üstündeyse düşman canı
// tur başına en çok %5 artar, altındaysa en çok %6 azalır; oran turlar arası yumuşatılır (EMA), tavan turla yavaş yükselir.
// Tur çok uzun sürerse ya da oyuncu çok hasar alırsa zorluk ASLA artmaz (yardım önceliklidir).
// Boss yenilince 2 tur zorluk artmaz: oyuncu boss sonrası güçlenmesini hisseder. Sürü turlarında tek atma oranı sayılmaz.
export const adaptTarget = (n) =>
  Math.min(BAL.adaptTargetMax, BAL.adaptTarget0 + n * BAL.adaptTargetPerWave);
export const oneShotTarget = (n) =>
  Math.max(BAL.adaptOneShotMin, BAL.adaptOneShot0 - BAL.adaptOneShotPerWave * Math.max(0, n - BAL.adaptFrom));
export const adaptCap = (n) => Math.min(BAL.adaptMax, 1 + BAL.adaptCapPerWave * Math.max(0, n - BAL.adaptFrom));
export const adaptDmgCap = (n) => Math.min(BAL.adaptDmgMax, 1 + BAL.adaptDmgCapPerWave * Math.max(0, n - 10));
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
export function adaptWave(w) {
  if (state.mode !== 'run') return;
  if (isBossWave(w.n)) {
    state.adaptHold = BAL.adaptHold; // boss sonrası nefes
    return;
  }
  if (w.n < BAL.adaptFrom) return;
  const dur = (state.clock || 0) - (w.t0 || 0),
    tg = adaptTarget(w.n) * tempoAt(w.n), // yavaş erken tempo turu uzatır: zorluğu düşürmesin
    mh = Math.max(1, stat(state.player, 'maxHp')),
    hr = (state.waveHurt || 0) / mh,
    kills = state.waveKillsA || 0,
    hold = (state.adaptHold || 0) > 0;
  // 1) tek atma oranı (sürü turları ve az öldürmeli turlar ölçülmez)
  let step = 0,
    r = null;
  if (!isSwarmWave(w.n) && kills >= 8) {
    r = (state.waveOne || 0) / kills;
    state.adaptR = state.adaptR == null ? r : state.adaptR * 0.6 + r * 0.4;
    step = clamp((state.adaptR - oneShotTarget(w.n)) * BAL.adaptGain, -BAL.adaptStepDown, BAL.adaptStepUp);
  }
  // 2) YARDIM yalnızca gerçekten zorlanınca: tur uzun sürdüyse ya da çok hasar aldıysan.
  // (Eskiden tek atma oranı hedefin altındaysa da yardım ediyordu: çok vuruşlu yeteneklerle (tırpan, zehir, zincir)
  // düşmanları hızla eritsen bile "tek atmıyor" sayılıp sürekli kolaylaşıyordu.)
  const struggling = dur > tg * 1.2 || hr > BAL.adaptHurtHigh;
  if (!struggling) step = Math.max(step, 0);
  if (!struggling && dur < tg * 0.6) step = Math.max(step, 0.02); // turu çok hızlı temizliyorsan da zorlaşır
  if (dur > tg * 1.5) step = Math.min(step, -BAL.adaptStepDown);
  else if (dur > tg * 1.2) step = Math.min(step, 0);
  if (hr > BAL.adaptHurtHigh) step = Math.min(step, -0.03);
  if (hold) step = Math.min(step, 0);
  state.adapt = clamp((state.adapt || 1) * (1 + step), BAL.adaptMin, Math.max(1, adaptCap(w.n)));
  // 3) düşman hasarı: neredeyse hiç hasar almıyorsan yavaşça artar, çok alıyorsan azalır
  const d = state.adaptD || 1;
  if (hr < BAL.adaptHurtLow && dur < tg * 1.3 && !hold)
    state.adaptD = Math.min(Math.max(1, adaptDmgCap(w.n)), d * BAL.adaptDmgUp);
  else if (hr > BAL.adaptHurtHigh) state.adaptD = Math.max(BAL.adaptDmgMin, d * BAL.adaptDmgDown);
  if (hold) state.adaptHold--;
  state.adaptLast = { n: w.n, dur, tg, hr, r, ema: state.adaptR, target: oneShotTarget(w.n), step };
}
export function startWave() {
  const w = state.wave;
  if (w.phase !== 'idle' || state.over || state.winAt) return;
  w.n++;
  w.phase = 'active';
  w.timer = 0;
  w.t0 = state.clock || 0;
  state.waveHurt = 0;
  state.waveKillsA = 0; // uyarlanabilir zorluk: bu turda ölen sıradan düşman / tek vuruşta ölen
  state.waveOne = 0;
  w.bossPending = isBossWave(w.n);
  w.swarmPending = isSwarmWave(w.n);
  w.miniPending =
    !w.bossPending &&
    w.n >= 4 &&
    Math.random() < Math.min(0.6, 0.2 + w.n * 0.015)
      ? w.n >= 25
        ? 2
        : 1
      : 0; // boss olmayan turlarda mini boss
  w.toSpawn = Math.round(
    (w.bossPending ? 10 + w.n * 2 : BAL.waveBase + w.n * BAL.wavePerWave) *
      (w.bossPending ? 1 : state.mut.crowd),
  );
  toast(
    (w.bossPending ? 'BOSS: ' + bossFor(w.n).def.name : 'Tur ' + w.n) +
      (w.swarmPending ? ' · SÜRÜ! Her yönden geliyorlar' : ''),
  );
  onWaveStart(w.n, w.bossPending);
  startObjective(w.n);
  waveQuests(w.n);
  state.bannerQ.push({
    text: 'TUR ' + w.n,
    sub: w.bossPending
      ? bossFor(w.n).def.name
      : w.swarmPending
        ? 'SÜRÜ GELİYOR!'
        : '',
    kind: w.bossPending ? 'boss' : w.swarmPending ? 'swarm' : 'wave',
  });
}

export function updateWaves(dt) {
  const w = state.wave;
  if (state.winAt && (state.clock || 0) >= state.winAt) {
    state.winAt = 0;
    if (!state.won && !state.over) onVictory();
  }
  if (w.phase === 'active') {
    w.timer -= dt;
    if (w.bossPending) {
      const b = bossFor(w.n),
        g = b.def.group;
      if (g) {
        const base = spawnPos(true);
        g.forEach((d, i) =>
          spawn(
            d,
            b.power,
            undefined,
            { x: base.x + (i - 1) * 60, y: base.y + (i % 2) * 40 },
            false,
            { group: b.def.name, groupN: g.length, bossName: b.def.name },
          ),
        );
      } else spawn(b.def, b.power);
      w.bossPending = false;
    }
    if (w.miniPending) {
      for (let i = 0; i < w.miniPending; i++) {
        const d = MINIBOSSES[Math.floor(Math.random() * MINIBOSSES.length)];
        spawn(d);
        toast('Mini boss: ' + d.name);
        state.bannerQ.push({ text: 'MİNİ BOSS', sub: d.name, kind: 'mini' });
      }
      w.miniPending = 0;
    }
    if (w.swarmPending) {
      // aynı anda, oyuncunun çevresinde çember
      const c = Math.min(
        BAL.swarmMax,
        BAL.swarmBase +
          Math.floor(w.n * BAL.swarmPerWave) +
          Math.floor(rnd(0, 8)),
      );
      for (let i = 0; i < c; i++)
        spawn(ENEMIES.swarmer, 1, (i * 6.283) / c + rnd(-0.1, 0.1));
      w.swarmPending = false;
    }
    if (w.toSpawn > 0 && w.timer <= 0) {
      const eliteP = w.n >= 8 ? Math.min(0.25, (w.n - 7) * 0.02) : 0;
      for (
        let i = 0, g = 1 + Math.floor(w.n / BAL.groupEvery);
        i < g && w.toSpawn > 0;
        i++, w.toSpawn--
      )
        spawn(pickType(w.n), 1, undefined, undefined, Math.random() < eliteP);
      w.timer = Math.max(BAL.spawnMin, BAL.spawnBase - w.n * BAL.spawnDecay);
    }
    if (
      !w.bossPending &&
      !w.swarmPending &&
      !w.miniPending &&
      w.toSpawn <= 0 &&
      !state.ents.some((e) => e.team === 'e' && !e.dormant)
    ) {
      adaptWave(w);
      w.phase = 'idle';
      w.cd = 2;
      state.coins += 5 + w.n * 2;
      state.vacuum = 3;
      onWaveEnd(w.n);
      endObjective();
      state.bannerQ.push({
        text: 'TUR ' + w.n + ' TAMAMLANDI',
        sub: '+' + (5 + w.n * 2) + ' altın',
        kind: 'done',
      }); // tur sonu: tüm altın/itemlar sana çekilir
      const p = state.player;
      p.hp = Math.min(stat(p, 'maxHp'), p.hp + stat(p, 'maxHp') * 0.25);
      toast('Tur ' + w.n + ' bitti! Bonus altın');
      // SON TUR: zafer ekranı hemen gelmez; son boss son sözünü söylesin, ölüm animasyonu bitsin (~4 sn)
      if (!state.won && state.map && w.n >= state.map.rounds) {
        state.winAt = (state.clock || 0) + 4;
        w.cd = 1e9;
      }
    }
  } else if (w.auto && !state.over && (w.cd -= dt) <= 0) startWave();
}
