// Yetenek ilerlemesi: kart seçimlerinden yeteneğin seviyesi (Sv 1-5) ve seçilen evrimi.
// HUD (alt bar ikonları + ipucu) ve silah çizimi (render/weapon.js) buradan okur.
import { state } from '../../core/state.js';
import { recount } from './synergy.js';
import { CARDS, LV_MAX, lvName, WEAPON_EVO, isSlotSkill } from '../../data/cards.js';

// evrim → yeni simge + renk (+ silah için sprite / iz rengi). Simgeler ui/pixelIconMap.js'te eşli olmalı.
export const EVO_LOOK = {
  // yetenek evrimleri (ad eki)
  Fırtına: { icon: '🌪️', col: '#7fd0ff' },
  Keskinlik: { icon: '🎯', col: '#ff6a6a' },
  Genişleme: { icon: '🌊', col: '#8fe3ff' },
  Yoğunlaşma: { icon: '💎', col: '#c07bff' },
  Sağanak: { icon: '💧', col: '#7fb0ff' },
  Yıkım: { icon: '💥', col: '#ff8a3d' },
  Halka: { icon: '💫', col: '#ffe07a' },
  Kasırga: { icon: '🌀', col: '#9ff0d0' },
  // silah evrimleri
  'Kasırga Kılıcı': { icon: '🌪️', col: '#7fe8ff', sprite: 'weapon_anime_sword', smear: '#c8f8ff' },
  'Kan Kılıcı': { icon: '🩸', col: '#ff4a5a', sprite: 'weapon_red_gem_sword', smear: '#ff7a85' },
  'Yağmur Yayı': { icon: '💧', col: '#7fb0ff', glow: '#5aa0ff' },
  'Avcı Yayı': { icon: '🎯', col: '#ffb347', glow: '#ffb347' },
  'Fırtına Asası': { icon: '⚡', col: '#7fd0ff', sprite: 'weapon_green_magic_staff', glow: '#7fd0ff' },
  'Kara Asa': { icon: '🌑', col: '#b070ff', glow: '#9040ff' },
};

const skillCard = (ab) =>
  CARDS.find((c) => c.kind === 'Skill' && c.part && c.part.ability && c.part.ability.id === ab.id);

// { lv: 0 (seviyesiz) | 1..5, evo: null | {name, desc, icon, col, ...} }
export function abProgress(ab) {
  if (ab.tags.includes('Weapon') && ab.id === state.weapon) {
    const defs = WEAPON_EVO[state.weapon],
      e = defs && defs[1].find((d) => state.picked.includes(d[0]));
    return { lv: 0, evo: e ? { name: e[0], desc: e[1], ...EVO_LOOK[e[0]] } : null };
  }
  const c = skillCard(ab);
  if (!c) return { lv: 0, evo: null };
  let lv = 1;
  for (let L = 2; L <= LV_MAX; L++) if (state.picked.includes(lvName(c.name, L))) lv = L;
  let evo = null;
  for (const suf of Object.keys(EVO_LOOK)) {
    const n = c.name + ': ' + suf;
    if (state.picked.includes(n)) {
      const cc = CARDS.find((x) => x.name === n);
      evo = { name: n, desc: cc && cc.desc, ...EVO_LOOK[suf] };
    }
  }
  return { lv, evo };
}

// silahın evrim görünümü (yoksa null)
export const weaponLook = () => {
  const defs = state.weapon && WEAPON_EVO[state.weapon],
    e = defs && defs[1].find((d) => state.picked.includes(d[0]));
  return e ? EVO_LOOK[e[0]] : null;
};

// YETENEK BIRAKMA (alt bar ✕): kartla alınmış yetenek, seviye/evrim kartları ve ona bağlı kartlar geri alınır.
// Yuva boşalır; yetenek kartı ileride yeniden gelebilir (Sv 1'den başlar).
export const droppable = (ab) => {
  const c = skillCard(ab);
  return !!(c && isSlotSkill(c) && state.picked.includes(c.name));
};
export function dropSkill(p, ab) {
  const c = skillCard(ab);
  if (!c || !isSlotSkill(c)) return false;
  const gone = new Set([c.name]);
  for (let changed = true; changed; ) {
    changed = false;
    for (const x of CARDS)
      if (!gone.has(x.name) && ((x.requires && gone.has(x.requires)) || (x.needs && x.needs.some((n) => gone.has(n))))) {
        gone.add(x.name);
        changed = true;
      }
  }
  for (const x of CARDS) {
    if (!gone.has(x.name) || !x.part) continue;
    p.parts = p.parts.filter((pt) => pt !== x.part);
    p.orbits = (p.orbits || []).filter((o) => o._part !== x.part);
  }
  p.abilities = p.abilities.filter((a) => a !== ab);
  if (p.cd) delete p.cd[ab.id];
  if (p.off) delete p.off[ab.id];
  // yerinde sil (diğer modüller aynı diziyi tutuyor olabilir)
  for (let i = state.picked.length - 1; i >= 0; i--) if (gone.has(state.picked[i])) state.picked.splice(i, 1);
  recount(); // sinerji sayıları
  return true;
}
