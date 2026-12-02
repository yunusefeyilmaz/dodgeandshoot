// Hangi varlık hangi sprite'ı kullanır. Anahtar: entity.spriteId (= data/enemies.js / data/bosses.js id'si),
// oyuncu için 'hero_<charId>'. Değer: 0x72 atlasındaki taban ad (…_idle_anim / …_run_anim / …_hit_anim / …_anim).
// Burada olmayan id'ler eski şekil çizimine düşer. 'x_' önekli tabanlar özgün atlastadır (assets/sprites/custom.png).
// w: elde tutulan silah (0x72 weapon_* karesi; 0x72 karakterleri silahsız çizilmiş). Tür addan çıkar: bow/staff/yakın dövüş.
// k: boyut çarpanı (varsayılan 1; sprite genişliği ≈ çarpışma çapı olacak şekilde otomatik ölçeklenir).
export const SPRITE_MAP = {
  // oyuncu sınıfları
  hero_warrior: { base: 'knight_m' },
  hero_archer: { base: 'elf_m' },
  hero_assassin: { base: 'lizard_m' },
  hero_mage: { base: 'wizzard_m' },
  hero_necro: { base: 'necromancer' },
  soldier: { base: 'skelet', w: 'weapon_rusty_sword' }, // nekromant iskelet askerleri

  // temel düşmanlar
  grunt: { base: 'orc_warrior', w: 'weapon_machete' },
  spitter: { base: 'swampy' },
  runner: { base: 'goblin', w: 'weapon_knife' },
  archer: { base: 'dwarf_m', w: 'weapon_bow' },
  bomber: { base: 'imp' },
  kamikaze: { base: 'pumpkin_dude' },
  magmaslime: { base: 'muddy' },
  tank: { base: 'ogre', w: 'weapon_big_hammer' },
  brute: { base: 'big_zombie', w: 'weapon_baton_with_spikes' },
  shaman: { base: 'orc_shaman', w: 'weapon_green_magic_staff' },
  mage: { base: 'doc', w: 'weapon_red_magic_staff' },
  orbiter: { base: 'wogol' },
  charger: { base: 'masked_orc', w: 'weapon_axe' },
  swarmer: { base: 'tiny_slug' },
  swordsman: { base: 'dwarf_f', w: 'weapon_regular_sword' },
  skarcher: { base: 'skelet', w: 'weapon_bow_2' },
  venomarcher: { base: 'lizard_f', w: 'weapon_bow' },
  firemage: { base: 'chort', w: 'weapon_red_magic_staff' },
  frostknight: { base: 'ice_zombie', w: 'weapon_lavish_sword' },
  knight: { base: 'knight_f', w: 'weapon_knight_sword' },

  // harita düşmanları
  wisp: { base: 'angel' },
  sporeling: { base: 'slug' },
  mummy: { base: 'zombie', w: 'weapon_rusty_sword' },
  cultist: { base: 'wizzard_f', w: 'weapon_green_magic_staff' },
  sentinel: { base: 'big_demon' },

  // --- özgün sprite'lar: assets/sprites/custom.png ('x_' önekli; üretici: tools/make-sprites.py) ---
  wolf: { base: 'x_wolf' },
  treant: { base: 'x_treant' },
  banshee: { base: 'x_banshee' },
  scorpion: { base: 'x_scorpion' },
  sandwraith: { base: 'x_sandwraith' },
  scarab: { base: 'x_scarab' },
  voidling: { base: 'x_voidling' },
  riftmage: { base: 'x_riftmage' },
  gazer: { base: 'x_gazer' },
  shade: { base: 'x_shade' },
  shadowclone: { base: 'x_shadowclone' }, // Kakaşi'nin çağırdığı klonlar

  // yoldaşlar (petler)
  pet_fox: { base: 'x_petFox' },
  pet_wolf: { base: 'x_petWolf' },
  pet_cat: { base: 'x_petCat' },
  pet_eagle: { base: 'x_petEagle' },
  pet_dragon: { base: 'x_petDragon', k: 1.25 },

  // mini bosslar
  boneKnight: { base: 'x_boneKnight' },
  bombDwarf: { base: 'x_bombDwarf' },
  venomSpider: { base: 'x_venomSpider' },
  ghost: { base: 'x_ghost' },
  scytheWitch: { base: 'x_scytheWitch' },
  windGenie: { base: 'x_windGenie' },

  // bosslar (Hulud burada yok: parçalı solucan; baş/gövde/kuyruk sprite'larını entities.js drawWorm döndürerek çizer)
  shadowWarden: { base: 'x_shadowWarden' },
  bloodPriest: { base: 'x_bloodPriest' },
  nel: { base: 'x_nel' },
  don: { base: 'x_don' },
  peshce: { base: 'x_peshce' },
  kaboom: { base: 'x_kaboom' },
  itsugo: { base: 'x_itsugo' },
  windLord: { base: 'x_windLord' },
  vesper: { base: 'x_vesper' },
  venomQueen: { base: 'x_venomQueen' },
  kronos: { base: 'x_kronos' },
  iceDragon: { base: 'x_iceDragon' },
  fireLord: { base: 'x_fireLord' },
  raiden: { base: 'x_raiden' },
  crimsonGolem: { base: 'x_crimsonGolem' },
  ironTitan: { base: 'x_ironTitan' },
  nefer: { base: 'x_nefer' },
  magmor: { base: 'x_magmor' },
  ancientSpirit: { base: 'x_ancientSpirit' },
  garu: { base: 'x_garu' },
  itachi: { base: 'x_itachi' },
  kakashi: { base: 'x_kakashi' },
  pain: { base: 'x_pain' },
  kenpachi: { base: 'x_kenpachi' },
  byakuro: { base: 'x_byakuro' },
  ulkiora: { base: 'x_ulkiora' },
  grimmjow: { base: 'x_grimmjow' },
  aizen: { base: 'x_aizen' },
  frieza: { base: 'x_frieza' },
  sukuna: { base: 'x_sukuna' },
};
