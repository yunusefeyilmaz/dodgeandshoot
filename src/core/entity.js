import { state, dist } from './state.js';
export const BASE = {
  maxHp: 100,
  speed: 100,
  damage: 1,
  ad: 0,
  ap: 0,
  attackSpeed: 1,
  haste: 0,
  critChance: 0,
  critDmg: 1.5,
  armor: 0,
  mr: 0,
  armorPen: 0,
  lethality: 0,
  magicPen: 0,
  magicFlat: 0,
  regen: 0,
  lifesteal: 0,
  omnivamp: 0,
  magnet: 60,
  luck: 0,
  backstab: 1,
  area: 1,
  pierce: 0,
  multishot: 0,
  poison: 0,
  chain: 0,
  slow: 0,
  voidShred: 0,
  knockback: 0,
  kbResist: 0,
  effPower: 1,
  resPen: 0,
  blast: 0,
  blastPower: 0.8,
  blastRadius: 1,
  blastCount: 0,
  dashCharges: 1,
  dashCdMul: 1,
  dashBlast: 0,
  dashTrail: 0,
  dashIframe: 0.22,
  crescent: 0,
  surge: 0,
  volley: 0,
  pull: 0,
  refreshDash: 0,
  dashSlash: 0,
  ricochet: 0,
  focus: 0,
  homing: 0,
  projSpeed: 1,
  killNova: 0,
  fifthBlast: 0,
  rageGain: 1,
  rageDur: 6,
  stillBonus: 1,
  shadowDmg: 0.8,
  arcanaEvery: 8,
  soulEvery: 6,
  soldierMax: 3,
  soldierLife: 18,
  orbitCount: 0,
  orbitSpeed: 1,
};
export const make = (o) => ({
  parts: [],
  abilities: [],
  cd: {},
  cdMax: {},
  wc: {},
  orbits: [],
  buffs: [],
  r: 10,
  ...o,
  base: { ...BASE, ...o.base },
});
export function addPart(e, p) {
  e.parts.push(p);
  if (p.ability && !e.abilities.includes(p.ability))
    e.abilities.push(p.ability);
  if (p.orbit) e.orbits.push({ ...p.orbit, pos: [], hit: new Map(), a: 0, _part: p }); // _part: yetenek bırakılınca silinir
}
// updateCombat içinde kare başına bir kez hesaplanan önbellek (her mermi/skill için dizi kopyalamak takılma yapıyordu)
export const foes = (c) =>
  state.fc
    ? c.team === 'p'
      ? state.fc.enemies
      : state.fc.friends
    : state.ents.filter(
        (e) => e.team !== c.team && e.hp > 0 && !e.isPet && !e.under,
      );
export const nearest = (c) =>
  foes(c).reduce((b, e) => (!b || dist(c, e) < dist(c, b) ? e : b), null);
