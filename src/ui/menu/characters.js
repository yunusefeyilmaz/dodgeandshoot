import { pageTour } from '../tutorial.js';
import { M, $, go, back } from './helpers.js';
import { menuState } from './menuState.js';
import { meta, save } from '../../core/save.js';
import { sfx } from '../../core/audio.js';
import {
  CHARS,
  CHAR_LIST,
  xpFor,
  MAX_CHAR_LEVEL,
} from '../../data/characters.js';
import {
  charMeta,
  isCharUnlocked,
  unlockChar,
  charPoints,
  charOwned,
  buyCharNode,
  resetCharTree,
} from '../../systems/player/characters.js';
import { renderTree } from '../tree.js';
import { nodeGlyph } from '../icons.js';
import { LABELS, fmtMod } from '../../core/labels.js';
import { mainScreen } from './home.js';

export function charsScreen() {
  if (!CHARS[menuState.viewC]) menuState.viewC = 'warrior';
  const c = CHARS[menuState.viewC],
    u = isCharUnlocked(menuState.viewC),
    cm = charMeta(menuState.viewC),
    need = xpFor(cm.lvl);
  M.innerHTML = `<div class="mwrap wide"><div class="mhead">${back}<h2>Karakterler</h2><div class="sub">Ruh: <b id="soul">${meta.souls || 0}</b></div></div>
    <div class="wlist">${CHAR_LIST.map((id) => {
      const x = CHARS[id],
        k = isCharUnlocked(id);
      return `<div class="wcard ${k ? '' : 'lock'} ${id === menuState.viewC ? 'sel' : ''}" data-c="${id}"><div class="ico">${x.icon}</div><b>${x.name}</b><small>${k ? 'Seviye ' + charMeta(id).lvl : x.cost + ' Ruh'}</small></div>`;
    }).join('')}</div>
    <div class="cdet"><div><h3 style="margin:4px 0">${c.icon} ${c.name}</h3><div class="dim">${c.desc}</div><div style="margin-top:6px"><b>${c.passive.name}</b><br><small>${c.passive.text}</small></div>
      <div style="margin-top:8px"><small>Başlangıç: ${c.mods.map((m) => fmtMod(m) + ' ' + (LABELS[m.stat] || m.stat)).join(', ')}</small></div>
      ${
        u
          ? `<div style="margin-top:10px">Seviye <b>${cm.lvl}</b>${cm.lvl >= MAX_CHAR_LEVEL ? ' (maks.)' : ` · Deneyim ${cm.xp}/${need}`}</div><div class="xpb"><i style="width:${cm.lvl >= MAX_CHAR_LEVEL ? 100 : (100 * cm.xp) / need}%"></i></div>
      <div style="margin-top:6px">Ruh Puanı: <b id="cp">${charPoints(menuState.viewC)}</b> <small>(her seviye 1 puan)</small></div>`
          : `<div style="margin-top:12px"><button class="big" id="cUnlock" ${(meta.souls || 0) >= c.cost ? '' : 'disabled'}>Aç — ${c.cost} Ruh</button></div>`
      }</div>
      <div>${u ? `<div class="treehead"><b>${c.name} ağacı</b><button id="cReset">Puanları sıfırla</button></div><div id="ctree" class="treewrap"></div>` : '<div class="dim">Ruh toplayarak karakteri aç. Ruh, her koşu sonunda kazanılır (öldürme, tur ve boss başına).</div>'}</div></div></div>`;
  $('mBack').onclick = () => go(mainScreen);
  M.querySelectorAll('[data-c]').forEach((e) => {
    e.onclick = () =>
      go(() => {
        menuState.viewC = e.dataset.c;
        charsScreen();
      });
  });
  if ($('cUnlock'))
    $('cUnlock').onclick = () => {
      if (unlockChar(menuState.viewC)) {
        sfx('click');
        menuState.selC = menuState.viewC;
        meta.settings.char = menuState.selC;
        save(true);
        charsScreen();
      }
    };
  if (u) {
    const draw = () => {
      $('cp').textContent = charPoints(menuState.viewC);
      renderTree($('ctree'), c.tree, {
        icon: nodeGlyph,
        max: () => 1,
        cost: (n) => n.cost + ' RP',
        level: (n) => (charOwned(menuState.viewC, n.id) ? 1 : 0),
        can: (n) =>
          !charOwned(menuState.viewC, n.id) &&
          charPoints(menuState.viewC) >= n.cost &&
          (!n.parent || charOwned(menuState.viewC, n.parent)),
        sub: (n) => (charOwned(menuState.viewC, n.id) ? 'Açık ✓' : n.cost + ' Ruh Puanı'),
        tip: (n) =>
          `<b>${n.name}</b><div>${n.desc}</div><div class="dim">${charOwned(menuState.viewC, n.id) ? 'Açık' : 'Maliyet: ' + n.cost + ' Ruh Puanı'}</div>`,
        buy: (n) => {
          if (buyCharNode(menuState.viewC, n)) sfx('click');
        },
        rerender: draw,
      });
    };
    draw();
    $('cReset').onclick = () =>
      go(() => {
        resetCharTree(menuState.viewC);
        charsScreen();
      });
  }
  pageTour('p_chars');
}
