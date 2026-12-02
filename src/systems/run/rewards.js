import { state, rnd, dist, toast } from '../../core/state.js';
import { on } from '../../core/events.js';
import { stat } from '../../core/stats.js';
import { weightsFor, rarityBoost } from '../../core/rarity.js';
import { BAL } from '../../data/balance.js';
import { ITEMS } from '../../data/items.js';
import { addItem } from '../player/inventory.js';
import { burst, ring } from '../fx.js';
import { sfx } from '../../core/audio.js';
import { meta } from '../../core/save.js';
import { RARITIES } from '../../core/rarity.js';

export const xpNeed = () =>
  Math.round(10 + 5 * state.level + 0.5 * state.level * state.level); // level atlama giderek yavaşlar

// Öldürme: altın, xp, item. Luck: altın değeri, item şansı ve item nadirliğini artırır (boss'ta ekstra).
on('Kill', ({ target: t }) => {
  if (t.team !== 'e' || t.crystal) return;
  const luck = stat(state.player, 'luck');
  state.kills++;
  state.xp += t.xp * (1 + 0.15 * state.heat);
  if (t.dropId)
    state.pickups.push({
      type: 'item',
      def: ITEMS.find((i) => i.id === t.dropId),
      x: t.x + 20,
      y: t.y,
    }); // bosa özel ödül
  const k = t.boss ? 8 : t.mini ? 4 : 1;
  for (let i = 0; i < k; i++)
    state.pickups.push({
      type: 'coin',
      v: Math.max(
        1,
        Math.round(
          (t.coin / k) *
            BAL.coinMul *
            state.mut.coinMul *
            (1 + 0.15 * state.heat) *
            (1 + luck * 0.01),
        ),
      ),
      x: t.x + rnd(-18, 18),
      y: t.y + rnd(-18, 18),
    });
  const chance = t.boss
    ? 1
    : t.mini
      ? 0.25
      : Math.min(
          BAL.itemDropMax,
          (BAL.itemDropBase + luck * BAL.itemDropLuck) /
            (1 + state.wave.n * 0.1),
        ) *
        (t.elite
          ? 3
          : 1) /* tur başına ~1 item: düşman sayısı arttıkça kill başına şans düşer */ *
        state.mut.itemMul; // item şansı düşük; boss garantili
  if (Math.random() < chance) {
    state.pickups.push({
      type: 'item',
      def: rollItem(t.boss ? 5 : t.mini ? 3 : t.elite ? 2 : 0, t.boss ? 3 : 0),
      x: t.x,
      y: t.y,
    }); // luck+tur+boss bonusu; her boss en az Destansı item düşürür
  }
});

export function updatePickups(dt) {
  // toplama: mıknatıs, tur sonu süpürgesi (vacuum), eski altınlar otomatik toplanır -> birikme/kasma yok
  const p = state.player,
    vac = state.vacuum > 0,
    m = vac ? 1e5 : stat(p, 'magnet');
  if (vac) state.vacuum -= dt;
  const keep = [],
    credit = (k) => {
      state.coins += k.v;
      meta.stats.coins += k.v;
    };
  for (const k of state.pickups) {
    const d = dist(k, p);
    k.age = (k.age || 0) + dt;
    if (k.type === 'item') {
      if (k.age > BAL.itemLife) continue;
      if (state.inventory.indexOf(null) < 0) {
        if (d < 14 && state.msgT <= 0) toast('Envanter dolu!');
        keep.push(k);
        continue;
      }
    } else if (k.age > BAL.coinLife) {
      credit(k);
      continue;
    }
    if (d < m) {
      const sp = (vac ? 900 : 260 + (m - d)) * dt,
        dd = d || 1;
      k.x += ((p.x - k.x) / dd) * sp;
      k.y += ((p.y - k.y) / dd) * sp;
    }
    if (d > 14) {
      keep.push(k);
      continue;
    }
    if (k.type === 'coin') {
      credit(k);
      burst(k.x, k.y, '#e0b040', 3, 80, 0.3);
      sfx('coin');
      continue;
    }
    if (addItem(k.def)) {
      const c = RARITIES[k.def.rarity].col;
      ring(k.x, k.y, 40, c);
      burst(k.x, k.y, c, 10, 160, 0.5);
      sfx('item');
    } else keep.push(k);
  }
  if (keep.length > 320)
    for (let i = 0; i < keep.length - 320; i++)
      if (keep[i].type === 'coin') {
        credit(keep[i]);
        keep[i] = null;
      } // sert üst sınır
  state.pickups = keep.length > 320 ? keep.filter(Boolean) : keep;
}

// Item seçimi (sandık/tüccar için): luck + bonus, en az minTier. unique/lanetli itemlar rastgele gelmez.
export function rollItem(bonus = 0, minTier = 0) {
  const luck = rarityBoost(bonus),
    pool = ITEMS.filter((i) => !i.unique && RARITIES[i.rarity].tier >= minTier),
    ws = weightsFor(pool, luck);
  let x = Math.random() * ws.reduce((a, b) => a + b, 0);
  const idx = ws.findIndex((w) => (x -= w) <= 0);
  return pool[idx < 0 ? 0 : idx];
}
