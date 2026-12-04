import { pageTour } from '../tutorial.js';
import { M, $, hov, go, back } from './helpers.js';
import { menuState } from './menuState.js';
import { sfx } from '../../core/audio.js';
import { WEAPONS } from '../../data/weapons.js';
import {
  points,
  owned,
  buyNode,
  resetTree,
  isUnlocked,
} from '../../systems/meta/bossTree.js';
import { renderTree } from '../tree.js';
import { nodeGlyph } from '../icons.js';
import { weaponScreen } from './play.js';

export function treeScreen() {
  M.innerHTML = `<div class="mwrap wide"><div class="mhead">${back}<h2>Silah Ağacı</h2><div class="rchips"><span>🏆 Boss Puanı <b id="bp"></b></span></div></div>
    <div class="wtabs">${Object.entries(WEAPONS)
      .map(
        ([id, w]) =>
          `<button data-w="${id}" class="${id === menuState.selW ? 'on' : ''}" ${isUnlocked(id) ? '' : 'disabled'}>${isUnlocked(id) ? w.icon + ' ' + w.name : '🔒 ???'}</button>`,
      )
      .join(
        '',
      )}<button id="mReset" class="rst">↺ Puanları sıfırla</button></div>
    <div class="shoplay"><div id="mtree" class="treewrap"></div><aside class="tdetail" id="mdet"><h4>DETAY</h4><div class="dim">${document.body.classList.contains('touch') ? 'Bir yeteneğe dokun.' : 'Bir yeteneğin üstüne gel.'}</div></aside></div></div>`;
  $('mBack').onclick = () => go(weaponScreen);
  M.querySelectorAll('[data-w]').forEach(
    (b) =>
      (b.onclick = () =>
        go(() => {
          menuState.selW = b.dataset.w;
          treeScreen();
        })),
  );
  const draw = () => {
    $('bp').textContent = points();
    renderTree($('mtree'), WEAPONS[menuState.selW].tree, {
      icon: nodeGlyph,
      max: () => 1,
      cost: (n) => n.cost + ' BP',
      level: (n) => (owned(menuState.selW, n.id) ? 1 : 0),
      can: (n) => !owned(menuState.selW, n.id) && points() >= n.cost,
      detail: $('mdet'),
      sub: (n) => (owned(menuState.selW, n.id) ? 'Açık ✓' : n.cost + ' Boss Puanı'),
      tip: (n) =>
        `<h4>${n.name.toUpperCase()}</h4><div>${n.desc}</div><div class="dim" style="margin-top:6px">${owned(menuState.selW, n.id) ? '✔ Açık' : 'Maliyet: ' + n.cost + ' Boss Puanı' + (points() >= n.cost ? '' : ' (yetersiz)')}</div>`,
      buy: (n) => {
        if (buyNode(menuState.selW, n)) sfx('click');
      },
      rerender: draw,
    });
  };
  draw();
  $('mReset').onclick = () =>
    go(() => {
      resetTree();
      treeScreen();
    });
  hov(
    $('mReset'),
    "Harcanan tüm Boss Puanı'larını geri alır, ağacı yeniden kurabilirsin",
  );
  pageTour('p_tree');
}
