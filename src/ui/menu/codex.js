import { pageTour } from '../tutorial.js';
import { M, $, go, back } from './helpers.js';
import { menuState } from './menuState.js';
import { meta } from '../../core/save.js';
import { RARITIES } from '../../core/rarity.js';
import { sfx } from '../../core/audio.js';
import { CARDS } from '../../data/cards.js';
import { CLASSES } from '../../data/classes.js';
import { ITEMS } from '../../data/items.js';
import { itemIconHtml } from '../pixelIcons.js';
import { PETS } from '../../data/pets.js';
import { BOSSES } from '../../data/enemies.js';
import { cardGlyph, CLASS_GLYPH } from '../icons.js';
import { mainScreen } from './home.js';

// KODEKS: keşfettiklerin renkli, keşfetmediklerin gizemli silüet. Merak + koleksiyon hedefi.
export function codexScreen() {
  const F = meta.found,
    rar = (r) => RARITIES[r || 'common'] || RARITIES.common;
  const T = {
    cards: {
      n: 'Kartlar',
      l: CARDS.filter((c) => c.codex && !c.needs).map((c) => ({
        id: c.name,
        name: c.name,
        r: c.rarity,
        ic: cardGlyph(c),
        d: c.desc,
        f: !!F.cards[c.name],
      })),
    },
    evo: {
      n: 'Evrimler',
      l: CARDS.filter((c) => c.needs).map((c) => ({
        id: c.name,
        name: c.name,
        r: c.rarity,
        ic: '🌟',
        d: c.desc,
        f: !!F.cards[c.name],
        extra: 'Tarif: ' + c.needs.join(' + '),
      })),
    },
    classes: {
      n: 'Sınıflar',
      l: Object.entries(CLASSES).map(([id, c]) => ({
        id,
        name: c.name,
        r: c.rarity,
        ic: CLASS_GLYPH[id] || '🎭',
        d: c.desc,
        f: !!F.classes[id],
      })),
    },
    items: {
      n: 'Eşyalar',
      l: ITEMS.map((i) => ({
        id: i.id,
        name: i.name,
        r: i.rarity,
        ic: itemIconHtml(i),
        d: i.desc,
        f: !!F.items[i.id],
      })),
    },
    pets: {
      n: 'Yoldaşlar',
      l: Object.entries(PETS).map(([id, p]) => ({
        id,
        name: p.name,
        r: 'rare',
        ic: p.icon || '🐾',
        d: p.desc,
        f: !!F.pets[id],
      })),
    },
    bosses: {
      n: 'Bosslar',
      l: BOSSES.map((b) => ({
        id: b.name,
        name: b.name,
        r: 'epic',
        ic: '👹',
        d: 'Boss',
        f: meta.bossesDefeated.includes(b.name),
      })),
    },
  };
  const tot = Object.values(T).reduce((a, t) => a + t.l.length, 0),
    got = Object.values(T).reduce(
      (a, t) => a + t.l.filter((x) => x.f).length,
      0,
    );
  const cur = T[menuState.cxTab],
    list = cur.l
      .slice()
      .sort(
        (a, b) =>
          RARITIES[a.r || 'common'].tier - RARITIES[b.r || 'common'].tier ||
          a.name.localeCompare(b.name, 'tr'),
      );
  const sel = list.find((x) => x.id === menuState.cxSel) || null;
  M.innerHTML = `<div class="mwrap wide"><div class="mhead">${back}<h2>Kodeks</h2><div class="rchips"><span>📖 <b>${got}</b> / ${tot} <small>(%${Math.round((100 * got) / tot)})</small></span></div></div>
    <div class="wtabs">${Object.entries(T)
      .map(
        ([k, t]) =>
          `<button data-t="${k}" class="${k === menuState.cxTab ? 'on' : ''}">${t.n} <small>${t.l.filter((x) => x.f).length}/${t.l.length}</small></button>`,
      )
      .join('')}</div>
    <div class="shoplay"><div class="cxgrid">${list.map((x) => `<div class="cx ${x.f ? 'f' : ''} ${sel && sel.id === x.id ? 'sel' : ''}" data-i="${x.id.replace(/"/g, '&quot;')}" style="--c:${rar(x.r).col}"><em>${x.f ? x.ic : '❔'}</em><small>${x.f ? x.name : '???'}</small></div>`).join('')}</div>
      <aside class="tdetail" id="cxd">${sel ? (sel.f ? `<h4 style="color:${rar(sel.r).col}">${sel.name.toUpperCase()}</h4><div class="dim">${rar(sel.r).name}</div><p>${sel.d}</p>${sel.extra ? '<div class="dim">' + sel.extra + '</div>' : ''}` : `<h4>???</h4><div class="dim">${rar(sel.r).name}</div><p>Henüz keşfedilmedi. Oynayarak bul!</p>${sel.extra ? '<div class="dim">Tarif: ??? + ???</div>' : ''}`) : '<h4>DETAY</h4><div class="dim">Bir öğeye tıkla.</div>'}</aside></div></div>`;
  $('mBack').onclick = () => go(mainScreen);
  M.querySelectorAll('[data-t]').forEach(
    (b) =>
      (b.onclick = () =>
        go(() => {
          menuState.cxTab = b.dataset.t;
          menuState.cxSel = null;
          codexScreen();
        })),
  );
  M.querySelectorAll('[data-i]').forEach(
    (c) =>
      (c.onclick = () => {
        menuState.cxSel = c.dataset.i;
        sfx('click');
        codexScreen();
      }),
  );
  pageTour('p_codex');
}
