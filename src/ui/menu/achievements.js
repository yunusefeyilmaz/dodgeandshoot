import { pageTour } from '../tutorial.js';
import { M, $, hov, go, back } from './helpers.js';
import { menuState } from './menuState.js';
import { meta } from '../../core/save.js';
import { RARITIES } from '../../core/rarity.js';
import { WEAPONS } from '../../data/weapons.js';
import { CARDS } from '../../data/cards.js';
import { CLASSES, KOMBOS, SYNERGIES } from '../../data/classes.js';
import { ITEMS } from '../../data/items.js';
import { PETS } from '../../data/pets.js';
import { ACHIEVEMENTS } from '../../data/achievements.js';
import { isUnlocked } from '../../systems/meta/bossTree.js';
import { mainScreen } from './home.js';

function entries() {
  const rc = (id) => RARITIES[id || 'common'];
  return {
    ach: ACHIEVEMENTS.map((a) => ({
      f: !!meta.ach[a.id],
      t: a.name,
      s: a.desc,
      col: '#e0b040',
      show: 1,
    })),
    weapons: Object.entries(WEAPONS).map(([id, w]) => ({
      f: isUnlocked(id),
      t: w.icon + ' ' + w.name,
      s: `Öldürme: ${meta.weaponKills[id] || 0} · En iyi seri: ${meta.weaponStreak[id] || 0}`,
      h: w.unlock ? 'Kilit: ' + w.unlock.text : '',
      col: '#4aa3ff',
      d: w.desc,
    })),
    cards: CARDS.filter((c) => c.codex).map((c) => ({
      f: !!meta.found.cards[c.name],
      t: c.name,
      s: `${rc(c.rarity).name} · Öldürme: ${meta.cardKills[c.name] || 0}`,
      col: rc(c.rarity).col,
      d: c.desc,
    })),
    classes: Object.entries(CLASSES).map(([id, c]) => ({
      f: !!meta.found.classes[id],
      t: c.name,
      s: rc(c.rarity).name,
      col: rc(c.rarity).col,
      d: c.desc,
    })),
    combos: (() => {
      const ids = Object.keys(CLASSES).sort(),
        o = [];
      for (let i = 0; i < ids.length; i++)
        for (let j = i + 1; j < ids.length; j++) {
          const k = ids[i] + '+' + ids[j];
          o.push({
            f: !!meta.found.combos[k],
            t: (KOMBOS[k] || { name: 'Uyum' }).name,
            s: CLASSES[ids[i]].name + ' + ' + CLASSES[ids[j]].name,
            col: '#e0b040',
            d: 'İki sınıf birlikteyken her vuruşa ekstra kombo hasarı.',
          });
        }
      for (const [k, sy] of Object.entries(SYNERGIES)) {
        const [w, c] = k.split(':');
        o.push({
          f: !!meta.found.combos['w:' + k],
          t: sy.name,
          s: WEAPONS[w].name + ' + ' + CLASSES[c].name,
          col: '#4aa3ff',
          d: sy.desc,
        });
      }
      return o;
    })(),
    pets: Object.entries(PETS).map(([id, d]) => ({
      f: !!meta.found.pets[id],
      t: d.icon + ' ' + d.name,
      s: rc(d.rarity).name,
      col: rc(d.rarity).col,
      d: d.desc,
    })),
    items: ITEMS.map((i) => ({
      f: !!meta.found.items[i.id],
      t: i.name,
      s: rc(i.rarity).name,
      col: rc(i.rarity).col,
      d: i.desc || 'Bir eşyadır.',
    })),
  };
}
export function achScreen() {
  const TABS = [
      ['ach', 'Başarımlar'],
      ['weapons', 'Silahlar'],
      ['cards', 'Kartlar'],
      ['classes', 'Sınıflar'],
      ['combos', 'Kombolar'],
      ['pets', 'Yoldaşlar'],
      ['items', 'Eşyalar'],
    ],
    E = entries(),
    list = E[menuState.tab];
  M.innerHTML = `<div class="mwrap wide"><div class="mhead">${back}<h2>Başarılar</h2><div class="sub">${list.filter((e) => e.f).length} / ${list.length} açık</div></div>
    <div class="tabs">${TABS.map(([k, n]) => `<button data-t="${k}" class="${k === menuState.tab ? 'on' : ''}">${n} (${E[k].filter((e) => e.f).length}/${E[k].length})</button>`).join('')}</div>
    <div class="grid">${list.map((e) => `<div class="tile ${e.f || e.show ? '' : 'lock'} ${e.f ? '' : 'dim'}" style="--c:${e.col}"><b>${e.f ? e.t : e.show ? '🔒 ' + e.t : '🔒 ???'}</b><small>${e.f || e.show ? e.s : e.h || 'Henüz keşfedilmedi'}</small></div>`).join('')}</div></div>`;
  $('mBack').onclick = () => go(mainScreen);
  M.querySelectorAll('[data-t]').forEach(
    (b) =>
      (b.onclick = () =>
        go(() => {
          menuState.tab = b.dataset.t;
          achScreen();
        })),
  );
  M.querySelectorAll('.tile').forEach((t, i) => {
    const e = list[i];
    hov(
      t,
      e.f
        ? `<b style="color:${e.col}">${e.t}</b><div class="dim">${e.d || e.s}</div>`
        : e.show
          ? `<b>${e.t}</b><div class="dim">${e.s} (kilitli)</div>`
          : '<b>Kilitli</b><div class="dim">Oyun içinde keşfet</div>',
    );
  });
  pageTour('p_ach');
}
