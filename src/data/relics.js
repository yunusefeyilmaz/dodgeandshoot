// ÖZEL EŞYALAR (kalıntılar): bosslardan görevle kazanılır. Envanterde ayrı bir yuvada durur, satılamaz, yer kaplamaz.
const mod = (stat, value, op = 'add') => ({ stat, op, value });
export const RELICS = {
  ren_blade: {
    id: 'ren_blade',
    name: "Ren'in Kılıcı",
    rarity: 'legendary',
    relic: true,
    desc: 'Yenilen kılıç ustasının yere sapladığı katana. Satılamaz.',
    build: () => ({
      mods: [mod('ad', 18), mod('critChance', 0.08), mod('critDmg', 0.25), mod('attackSpeed', 1.1, 'mul')],
    }),
  },
};
