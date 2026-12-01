import { meta } from '../../core/save.js';

// Menü ekranları arası paylaşılan değişken durum (import edilen bağlar salt okunur olduğundan tek nesne).
export const menuState = {
  tab: 'ach',
  selW: 'sword',
  selM: meta.settings.map || 'forest',
  selC: meta.settings.char || 'warrior',
  viewC: 'warrior',
  cxTab: 'cards',
  cxSel: null,
  guideI: 0,
};
