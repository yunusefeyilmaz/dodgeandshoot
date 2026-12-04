// KOŞU KAYDI: tur arasında (dalga 'idle', ekranda seçim yokken) koşu otomatik kaydedilir; sekme kapanır / telefon
// kilitlenirse ana menüde "Devam et" çıkar. Ölüm, zafer sonrası çıkış ve "Menüye dön" kaydı siler.
// Sonuç değil GİRDİ saklanır: kartlar (state.picked sırası), sınıflar, eşyalar (id + öldürme sayısı), mağaza
// seviyeleri, özel eşya, sunak anlaşmaları (state.runLog). Devam edince startRun() ile aynı başlangıç kurulur ve
// bunlar oyundaki aynı kod yollarından yeniden uygulanır (kart apply, addClass, def.build...). Engeller ve
// olaylar yeniden üretilir. Kontrol: kayıttaki stat özeti ile yüklenen oyuncunun statları karşılaştırılır.
import { state, toast } from '../../core/state.js';
import { addPart } from '../../core/entity.js';
import { stat } from '../../core/stats.js';
import { CARDS } from '../../data/cards.js';
import { ITEMS } from '../../data/items.js';
import { startRun } from './run.js';
import { addClass } from '../player/classes.js';
import { removePet } from '../player/pets.js';
import { recount } from '../player/synergy.js';
import { rebuildUpgrades } from '../player/upgrades.js';
import { giveRelic } from './sideQuests.js';

const KEY = 'dns_run',
  V = 1;
export const CHECK = ['maxHp', 'ad', 'ap', 'damage', 'attackSpeed', 'area', 'critChance', 'critDmg', 'armor', 'mr',
  'speed', 'haste', 'luck', 'dashCharges', 'orbitCount', 'lifesteal', 'regen', 'multishot', 'pierce'];
export const statSnap = (p) => Object.fromEntries(CHECK.map((k) => [k, +stat(p, k).toFixed(3)]));

const store = {
  get: () => {
    try {
      const d = JSON.parse(localStorage.getItem(KEY) || 'null');
      return d && d.v === V ? d : null;
    } catch {
      return null;
    }
  },
  set: (d) => {
    try {
      localStorage.setItem(KEY, JSON.stringify(d));
    } catch {}
  },
};
export const savedRun = store.get;
export function clearRun() {
  state.runCleared = true; // bu koşu bitti/bırakıldı: sayfa kapanırken (pagehide) yeniden kaydedilmesin
  try {
    localStorage.removeItem(KEY);
  } catch {}
}

// Güvenli an: koşu sürüyor, tur arası, ekranda kart/sınıf seçimi yok
const safe = () =>
  state.mode === 'run' && !state.over && !state.replaying && !state.runCleared && state.wave.phase === 'idle' && !state.paused;

export function saveRun() {
  if (!safe()) return false;
  const p = state.player,
    sword = state.quests.find((q) => q.kind === 'sword' && !q.done);
  store.set({
    v: V,
    at: Date.now(),
    weapon: state.weapon,
    map: state.mapId,
    mapName: state.map.name,
    char: state.charId,
    mutators: state.mutators.map((m) => m.id),
    n: state.wave.n,
    auto: state.wave.auto,
    s: {
      coins: state.coins, xp: state.xp, level: state.level, kills: state.kills, rerolls: state.rerolls,
      banishes: state.banishes, adapt: state.adapt, adaptD: state.adaptD, adaptR: state.adaptR, adaptHold: state.adaptHold, revive: state.revive, paid: state.paid,
      runTime: state.runTime, bossKillsRun: state.bossKillsRun, hitsTaken: state.hitsTaken, won: state.won,
      petSlots: state.petSlots, petSkillSlots: state.petSkillSlots, classSlots: state.classSlots,
      bestPower: state.bestPower, goalSouls: state.goalSouls, goalXp: state.goalXp, bestStreakRun: state.bestStreakRun,
    },
    curse: state.curse,
    banned: state.banned,
    picked: state.picked,
    classes: p.classes,
    upgradeLevels: state.upgradeLevels,
    inv: state.inventory.map((i) => i && { id: i.def.id, kills: i.kills || 0 }),
    relic: state.relic && { id: state.relic.def.id, kills: state.relic.kills || 0 },
    pets: state.pets.map((x) => x.petId),
    log: state.runLog || [],
    goals: state.goals,
    goalBase: state.goalBase,
    sword: sword && { x: sword.x, y: sword.y, cy: sword.cy, wave: sword.wave, active: sword.active },
    hpFrac: p.hp / stat(p, 'maxHp'),
    abil: p.abilities.map((a) => a.id),
    check: statSnap(p),
  });
  return true;
}

// Ana menü "Devam et": kaydı yeniden kurar. Döner: {ok, diff} (diff: kayıtla uyuşmayan statlar; boş olmalı)
export function resumeRun() {
  const d = store.get();
  if (!d) return { ok: false };
  // eski kayıt: yeniden adlandırılan sınıf / kalıntı / yetenek id'leri
  const RN = { sylas: 'spellthief', itsugo_blade: 'ren_blade', cero: 'chargeBeam', cerooscuras: 'voidBeam', grandrey: 'blueRoar', deathbeam: 'starLance', amaterasu: 'blackFlame', shinra: 'repulse', chibaku: 'gravityCore', hado: 'arcaneRain', fuga: 'flameArrow', reishi: 'spiritOrbs', senkei: 'bladeRing', senbon: 'petalStorm', lanza: 'voidLance', deathball: 'starCore', reiatsu: 'warAura', zan: 'rendChain', chidori: 'thunderBlade', garrapanther: 'clawChain', garupunch: 'baranPunch' };
  const rn = (x) => RN[x] || x;
  d.classes = (d.classes || []).map(rn);
  d.abil = (d.abil || []).map(rn);
  if (d.relic) d.relic.id = rn(d.relic.id);
  startRun(d.weapon, { map: d.map, char: d.char, mutators: d.mutators, resume: true });
  const p = state.player;
  state.replaying = true;
  try {
    for (const name of d.picked) {
      const c = CARDS.find((x) => x.name === name);
      if (!c) continue;
      if (c.apply) c.apply();
      else addPart(p, c.part);
    }
    state.picked = [...d.picked];
    for (const id of d.classes) addClass(id);
    state.upgradeLevels = { ...d.upgradeLevels };
    rebuildUpgrades();
    state.inventory = d.inv.map((it) => {
      const def = it && ITEMS.find((x) => x.id === it.id);
      if (!def) return null;
      const inst = { def, kills: it.kills };
      inst.part = def.build(inst);
      addPart(p, inst.part);
      return inst;
    });
    if (d.relic) {
      giveRelic(d.relic.id, true);
      if (state.relic) state.relic.kills = d.relic.kills;
    }
    state.runLog = d.log.map((x) => ({ mods: x.mods.map((m) => ({ ...m })) }));
    for (const x of state.runLog) addPart(p, x);
    for (const pt of [...state.pets]) if (!d.pets.includes(pt.petId)) removePet(pt); // sonradan bırakılan yoldaşlar
    Object.assign(state, d.s);
    state.curse = d.curse;
    state.banned = [...d.banned];
    if (d.goals) {
      state.goals = d.goals;
      state.goalBase = d.goalBase;
    }
    if (d.sword) {
      // Ren'in kılıcı yerde bekliyorsa yeniden sapla
      const o = { kind: 'sword', x: d.sword.x, y: d.sword.y + 20 };
      state.props.push(o);
      state.quests.push({
        id: 'q_sword', kind: 'sword', wave: d.sword.wave, active: d.sword.active,
        x: d.sword.x, y: d.sword.y, cy: d.sword.cy, r: 50, h: 80, need: 2.4, t: 0,
        title: 'Ren’in kılıcını al', icon: '⚔', col: '#ff7a5a', reward: 'özel eşya', prop: o,
      });
    }
    const bq = state.bannerQ.length;
    recount();
    state.bannerQ.length = bq; // yüklemede sinerji kademe afişleri yeniden gösterilmez
    const w = state.wave;
    w.n = d.n;
    w.phase = 'idle';
    w.auto = d.auto;
    w.cd = 6; // devam edince birkaç saniye nefes
    p.hp = Math.max(1, stat(p, 'maxHp') * d.hpFrac);
  } finally {
    state.replaying = false;
  }
  const now = statSnap(p),
    diff = CHECK.filter((k) => Math.abs(now[k] - d.check[k]) > 0.01 * Math.max(1, Math.abs(d.check[k]))).map(
      (k) => k + ': ' + d.check[k] + ' → ' + now[k],
    ),
    ab = p.abilities.map((a) => a.id).sort().join(),
    abWas = [...d.abil].sort().join();
  if (ab !== abWas) diff.push('yetenekler: ' + abWas + ' → ' + ab);
  if (diff.length) console.warn('Koşu kaydı farkı:', diff);
  toast('Koşu kaldığın yerden devam ediyor · Tur ' + (d.n + 1));
  return { ok: true, diff };
}

// Her kare (waves.js updateWaves): tur arasında 2 sn'de bir kaydet; sekme gizlenince hemen
let acc = 0;
export function tickRunSave(dt) {
  if ((acc += dt) < 2) return;
  acc = 0;
  saveRun();
}
addEventListener('pagehide', () => saveRun());
document.addEventListener('visibilitychange', () => {
  if (document.hidden) saveRun();
});
