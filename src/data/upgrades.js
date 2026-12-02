import { BAL } from './balance.js';
// Altın ile alınan statlar (ağaç). parent: üst yetenek açılınca görünür. Maliyet = base * BAL.shopCostMul * grow^seviye. max: seviye sınırı
export const U = (id, name, stat, op, value, base, grow, max, o = {}) => ({
  id,
  name,
  stat,
  op,
  value,
  base,
  grow,
  max,
  tag: o.tag,
  rarity: o.rarity,
  parent: o.parent,
  pet: o.pet,
  desc:
    op === 'add'
      ? '+' + (o.pct ? +(value * 100).toFixed(1) + '%' : value) + ' ' + name
      : '+%' + Math.round((value - 1) * 100) + ' ' + name,
});
export const UPGRADES = [
  U('ad', 'Saldırı Gücü', 'ad', 'add', 3, 10, 1.35, 25),
  U('as', 'Saldırı Hızı', 'attackSpeed', 'mul', 1.05, 12, 1.4, 12, {
    parent: 'ad',
  }),
  U('ls', 'Can Çalma (silah)', 'lifesteal', 'add', 0.015, 25, 1.5, 8, {
    pct: 1,
    parent: 'as',
  }),
  U('crit', 'Kritik Şansı', 'critChance', 'add', 0.02, 15, 1.4, 20, {
    pct: 1,
    parent: 'ad',
  }),
  U('critd', 'Kritik Hasarı', 'critDmg', 'add', 0.1, 15, 1.4, 15, {
    parent: 'crit',
  }),
  U('apen', 'Zırh Delme', 'armorPen', 'add', 0.03, 20, 1.45, 12, {
    pct: 1,
    parent: 'ad',
  }),
  U('leth', 'Sabit Zırh Delme', 'lethality', 'add', 2, 15, 1.4, 12, {
    parent: 'apen',
  }),
  U('ap', 'Büyü Gücü', 'ap', 'add', 3, 10, 1.35, 25),
  U('haste', 'Yetenek Hızlandırma', 'haste', 'add', 6, 20, 1.4, 12, {
    parent: 'ap',
  }),
  U('ov', 'Genel Can Çalma', 'omnivamp', 'add', 0.015, 25, 1.5, 8, {
    pct: 1,
    parent: 'haste',
  }),
  U('mpen', 'Büyü Delme', 'magicPen', 'add', 0.03, 20, 1.45, 12, {
    pct: 1,
    parent: 'ap',
  }),
  U('mflat', 'Sabit Büyü Delme', 'magicFlat', 'add', 2, 15, 1.4, 12, {
    parent: 'mpen',
  }),
  U('hp', 'Maksimum Can', 'maxHp', 'add', 15, 8, 1.3, 30),
  U('armor', 'Zırh', 'armor', 'add', 3, 12, 1.35, 20, { parent: 'hp' }),
  U('mr', 'Büyü Direnci', 'mr', 'add', 3, 12, 1.35, 20, { parent: 'hp' }),
  U('regen', 'Can Yenileme/sn', 'regen', 'add', 0.3, 15, 1.4, 15, {
    parent: 'hp',
  }),
  U('ms', 'Hareket Hızı', 'speed', 'add', 8, 10, 1.3, 10),
  U('mag', 'Mıknatıs Menzili', 'magnet', 'add', 20, 10, 1.35, 12, {
    parent: 'ms',
  }),
  U('kb', 'Geri İtme', 'knockback', 'add', 30, 10, 1.4, 8, { parent: 'ms' }),
];
// Seviye arttıkça her seviyenin kazancı da artar (maliyet gibi): i. seviyenin kazancı = değer * (1 + büyüme * i)
export const stepAt = (u, i) =>
  u.op === 'add'
    ? u.value * (1 + BAL.upgradeGrowth * i)
    : 1 + (u.value - 1) * (1 + BAL.upgradeGrowth * i);
export const totalAt = (u, L) => {
  let a = 0,
    m = 1;
  for (let i = 0; i < L; i++) {
    const s = stepAt(u, i);
    if (u.op === 'add') a += s;
    else m *= s;
  }
  return u.op === 'add' ? a : m;
};
