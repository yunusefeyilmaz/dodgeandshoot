// Hangi varlık hangi sprite'ı kullanır. Anahtar: entity.spriteId (= data/enemies.js / data/bosses.js id'si),
// oyuncu için 'hero_<charId>'. Değer: 0x72 atlasındaki taban ad (…_idle_anim / …_run_anim / …_hit_anim / …_anim).
// Burada olmayan id'ler eski şekil çizimine düşer (bosslar ve bazı harita düşmanları: ileride üretilecek).
// k: boyut çarpanı (varsayılan 1; sprite genişliği ≈ çarpışma çapı olacak şekilde otomatik ölçeklenir).
export const SPRITE_MAP = {
  // oyuncu sınıfları
  hero_warrior: { base: 'knight_m' },
  hero_archer: { base: 'elf_m' },
  hero_assassin: { base: 'lizard_m' },
  hero_mage: { base: 'wizzard_m' },
  hero_necro: { base: 'necromancer' },
  soldier: { base: 'skelet' }, // nekromant iskelet askerleri

  // temel düşmanlar
  grunt: { base: 'orc_warrior' },
  spitter: { base: 'swampy' },
  runner: { base: 'goblin' },
  archer: { base: 'dwarf_m' },
  bomber: { base: 'imp' },
  kamikaze: { base: 'pumpkin_dude' },
  magmaslime: { base: 'muddy' },
  tank: { base: 'ogre' },
  brute: { base: 'big_zombie' },
  shaman: { base: 'orc_shaman' },
  mage: { base: 'doc' },
  orbiter: { base: 'wogol' },
  charger: { base: 'masked_orc' },
  swarmer: { base: 'tiny_slug' },
  swordsman: { base: 'dwarf_f' },
  skarcher: { base: 'skelet' },
  venomarcher: { base: 'lizard_f' },
  firemage: { base: 'chort' },
  frostknight: { base: 'ice_zombie' },
  knight: { base: 'knight_f' },

  // harita düşmanları (eşi olmayanlar şimdilik şekil)
  wisp: { base: 'angel' },
  sporeling: { base: 'slug' },
  mummy: { base: 'zombie' },
  cultist: { base: 'wizzard_f' },
  sentinel: { base: 'big_demon' },
};
