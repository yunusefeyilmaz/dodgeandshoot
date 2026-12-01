// hp = taban can (BAL.enemyHp / BAL.bossHp ile çarpılır). stats: oyuncuyla AYNI stat isimleri (ad, ap, mr, critChance, armorPen, haste...). res: efekt dirençleri. dr: hasar azaltma.
// abilities: data/abilities.js'teki HERHANGİ bir skill. parts: ekstra mod/slot. orbit: dönen tırpanlar. dodge: kaçınma. deathBlast: ölünce patlar.
// id: kararlı slug (sprite anahtarı). name: kayıt dosyası + i18n anahtarı, DEĞİŞTİRME.
export const defineEnemy = (o) => ({
  xp: 1,
  coin: 1,
  abilities: [],
  armor: 0,
  kbResist: 0,
  shape: 'circle',
  ...o,
});

export const ARCHETYPES = {
  warrior: {
    stats: { ad: 5, mr: 5, critChance: 0.05 },
    hp: 55,
    speed: 60,
    armor: 10,
    r: 11,
    col: '#c86a3a',
    contact: 1.2,
    shape: 'square',
  },
  ranger: {
    stats: { ad: 4, critChance: 0.1, armorPen: 0.1 },
    hp: 26,
    speed: 55,
    armor: 0,
    r: 9,
    col: '#8fd28f',
    keep: 280,
    shape: 'tri',
  },
  caster: {
    stats: { ap: 6, mr: 10, haste: 10, magicPen: 0.15 },
    hp: 34,
    speed: 45,
    armor: 0,
    r: 10,
    col: '#7a7aff',
    keep: 300,
    shape: 'diamond',
  },
};

export const defineArchetypeEnemy = (archetype, abilities, o = {}) =>
  defineEnemy({
    ...ARCHETYPES[archetype],
    xp: 3,
    coin: 3,
    abilities,
    ...o,
  });

// Mini bosslar: boss olmayan turlarda ara sıra gelir; daha az skill/özellik, daha az can
export const defineMiniboss = (id, name, col, hp, speed, abilities, o = {}) =>
  defineEnemy({
    id,
    name,
    col,
    hp,
    speed,
    armor: 15,
    abilities,
    r: 19,
    xp: 12,
    coin: 14,
    mini: true,
    kbResist: 0.7,
    contact: 1.5,
    dr: 0.12,
    res: { slow: 0.5, poison: 0.3, void: 0.3, chain: 0.2 },
    stats: { ad: 6, ap: 6, mr: 10, critChance: 0.05 },
    ...o,
  });

export const defineBoss = (id, name, col, hp, speed, armor, abilities, o = {}) => ({
  id,
  name,
  col,
  hp,
  speed,
  armor,
  abilities,
  r: 26,
  xp: 30,
  coin: 40,
  boss: true,
  keep: 120,
  kbResist: 0.92,
  contact: 2,
  stats: {
    ad: 8,
    ap: 8,
    mr: 30,
    critChance: 0.08,
    critDmg: 1.7,
    armorPen: 0.1,
    magicPen: 0.1,
    haste: 10,
  },
  res: { slow: 0.8, poison: 0.5, void: 0.5, chain: 0.4 },
  dr: 0.25,
  shape: 'circle',
  ...o,
});
