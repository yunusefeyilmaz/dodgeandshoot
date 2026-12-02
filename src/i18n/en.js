// Türkçe -> İngilizce sözlük (tam kelime/ifade eşleşmesi, uzun ifadeler önce). Eksik olanlar Türkçe kalır; yeni satır eklemek yeterli.
// Konu sözlükleri src/i18n/en/ altında. DİKKAT: aşağıdaki birleştirme SIRASI anlamlıdır (anahtar ekleme sırası ve
// tekrarlanan anahtarlarda son değer kazanır); parçaları yeniden sıralama.
import {
  SKILL_NAMES,
  MUTATORS,
  STAR_ABILITIES,
  SKILL_TIPS,
  SKILL_TREE,
} from './en/abilities.js';
import { ACHIEVEMENT_TEXT, GOALS } from './en/achievements.js';
import { ARENA, THREAT } from './en/arena.js';
import {
  CARDS,
  CARD_NAMES,
  CARD_DESCS,
  SYNERGIES,
  BONDS,
  CARD_SCREEN,
} from './en/cards.js';
import { CHARACTERS, WEAPONS } from './en/characters.js';
import { LOADOUT, CLASS_NAMES } from './en/classes.js';
import { BESTIARY, ENEMY_NAMES, PET_NAMES, BOSS_ARENA } from './en/enemies.js';
import { ITEMS, ITEM_NAMES, PICKUPS } from './en/items.js';
import { MAPS, MAP_OBJECTS } from './en/maps.js';
import { MENU, MENU_MISC, CODEX, PAUSE } from './en/menu.js';
import { PHRASES } from './en/phrases.js';
import {
  KEYS,
  SETTINGS_GRAPHICS,
  SETTINGS_SHAKE,
  SETTINGS_EFFECTS,
  SETTINGS_TOUCH,
} from './en/settings.js';
import { STATS, STAT_LABELS, STAT_DESCS, STAT_FRAGMENTS } from './en/stats.js';
import { UI, RARITY, SUMMARY } from './en/ui.js';
import { TUTORIAL } from './en/tutorial.js';
import { SPLASHES } from '../data/splashes.js';
const SPLASH = Object.fromEntries(SPLASHES);

export const EN = {};
Object.assign(
  EN,
  MENU,
  UI,
  STATS,
  RARITY,
  LOADOUT,
  BESTIARY,
  CARDS,
  ITEMS,
  PHRASES,
  ARENA,
  CARD_NAMES,
  ITEM_NAMES,
  CLASS_NAMES,
  ENEMY_NAMES,
  SKILL_NAMES,
  MUTATORS,
  PET_NAMES,
  STAR_ABILITIES,
  STAT_LABELS,
  CARD_DESCS,
  SYNERGIES,
  CHARACTERS,
  WEAPONS,
  ACHIEVEMENT_TEXT,
  STAT_DESCS,
  MAPS,
  BOSS_ARENA,
  MENU_MISC,
  SKILL_TIPS,
  MAP_OBJECTS,
  KEYS,
  STAT_FRAGMENTS,
  SETTINGS_GRAPHICS,
  SETTINGS_SHAKE,
  SETTINGS_EFFECTS,
  BONDS,
  CARD_SCREEN,
  GOALS,
  SUMMARY,
  CODEX,
  SKILL_TREE,
  SETTINGS_TOUCH,
  PAUSE,
  PICKUPS,
  THREAT,
  TUTORIAL,
  SPLASH,
);
