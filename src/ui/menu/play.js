import { pageTour } from '../tutorial.js';
import { M, $, hov, go, back, stars } from './helpers.js';
import { menuState } from './menuState.js';
import { meta, save } from '../../core/save.js';
import { getLang } from '../../i18n/index.js';
import { sfx } from '../../core/audio.js';
import { WEAPONS } from '../../data/weapons.js';
import { isUnlocked, points } from '../../systems/meta/bossTree.js';
import { startRun } from '../../systems/run/run.js';
import { MAP_LIST } from '../../data/maps.js';
import { CHARS, CHAR_LIST } from '../../data/characters.js';
import {
  mapState,
  isMapUnlocked,
  starReq,
} from '../../systems/meta/campaign.js';
import { charMeta, isCharUnlocked } from '../../systems/player/characters.js';
import { setTip } from '../tooltip.js';
import { mainScreen } from './home.js';
import { treeScreen } from './weaponTree.js';
import { clearRun } from '../../systems/run/runSave.js';

// kilitli karakterler, oyuncu Karakterler sayfasını bir kez açana kadar ??? görünür (home.js seenFeat)
const known = () => !!(meta.settings.seenFeat && meta.settings.seenFeat.mChars);
export function weaponScreen() {
  menuState.selM = meta.settings.map || menuState.selM;
  menuState.selC = meta.settings.char || menuState.selC;
  if (!isUnlocked(menuState.selW)) menuState.selW = 'sword';
  if (!isMapUnlocked(menuState.selM)) menuState.selM = 'forest';
  if (!isCharUnlocked(menuState.selC)) menuState.selC = 'warrior';
  const maxH = meta.maxHeat || 0;
  meta.settings.heat = Math.min(meta.settings.heat || 0, maxH);
  M.innerHTML = `<div class="mwrap wide pickscr"><div class="mhead">${back}<h2>Sefere Çık</h2><div class="rchips"><span>👻 <b>${meta.souls || 0}</b></span><span>🏆 <b>${points()}</b></span></div></div>
    <div class="sh2">HARİTA</div><div class="pickrow">${MAP_LIST.map((mp) => {
      const u = isMapUnlocked(mp.id),
        ms = mapState(mp.id);
      return `<div class="pick wide ${u ? '' : 'lock'} ${mp.id === menuState.selM ? 'sel' : ''}" data-m="${mp.id}"><div class="pk-ico">${u ? mp.icon : '🔒'}</div><div class="pk-body"><b>${mp.name}</b>${u ? `<div>${stars(ms.stars)}</div><small>${mp.rounds} tur · ${mp.bosses.length} boss · zorluk ×${mp.diff}</small>${ms.best ? '<small>En iyi: tur ' + ms.best + '</small>' : ''}` : `<small>${mp.unlock.text}</small>`}</div></div>`;
    }).join('')}</div>
    <div class="sh2">KARAKTER</div><div class="pickrow">${CHAR_LIST.map(
      (id) => {
        const c = CHARS[id],
          u = isCharUnlocked(id);
        if (!u && !known()) // Karakterler sayfası açılana kadar kilitli karakterler gizemli
          return `<div class="pick lock myst" data-c="${id}"><div class="pk-ico">❔</div><div class="pk-body"><b>???</b><small>Karakterler sayfasında keşfet</small></div></div>`;
        return `<div class="pick ${u ? '' : 'lock'} ${id === menuState.selC ? 'sel' : ''}" data-c="${id}"><div class="pk-ico">${u ? c.icon : '🔒'}</div><div class="pk-body"><b>${c.name}</b>${u ? `<small>Seviye ${charMeta(id).lvl}</small><small class="ps">${c.passive.name}</small>` : `<small>${c.cost} Ruh</small>`}</div></div>`;
      },
    ).join('')}</div>
    <div class="sh2">SİLAH</div><div class="pickrow">${Object.entries(WEAPONS)
      .map(([id, w]) => {
        const u = isUnlocked(id);
        return `<div class="pick ${u ? '' : 'lock'} ${id === menuState.selW ? 'sel' : ''}" data-w="${id}"><div class="pk-ico">${u ? w.icon : '🔒'}</div><div class="pk-body"><b>${u ? w.name : '???'}</b>${u ? `<small>Öldürme ${meta.weaponKills[id] || 0}</small><small>En iyi seri ${meta.weaponStreak[id] || 0}</small>` : `<small>${w.unlock.text}</small>`}</div></div>`;
      })
      .join('')}</div>
    <div class="launch"><div class="lz"><b>ZORLUK</b><div class="heatseg" id="heatSeg">${[0, 1, 2, 3, 4, 5].map((h) => `<button data-h="${h}" ${h > maxH ? 'disabled' : ''} class="${h === meta.settings.heat ? 'on' : ''}">${h > maxH ? '🔒' : h}</button>`).join('')}</div><small id="heatV"></small></div>
      <button class="big" id="mTree">🌳 Silah Ağacı <em>${points()} BP</em></button><button class="big go" id="mGo">▶ BAŞLA</button></div></div>`;
  $('mBack').onclick = () => go(mainScreen);
  M.querySelectorAll('[data-m]').forEach((c) => {
    const mp = MAP_LIST.find((x) => x.id === c.dataset.m),
      u = isMapUnlocked(mp.id);
    c.onclick = () =>
      u &&
      go(() => {
        menuState.selM = mp.id;
        meta.settings.map = menuState.selM;
        save(true);
        weaponScreen();
      });
    hov(
      c,
      u
        ? `<b>${mp.name}</b><div class="dim">${mp.desc}</div><div class="dim">Yıldızlar:<br>${[1, 2, 3].map((n) => (mapState(mp.id).stars >= n ? '★ ' : '☆ ') + starReq(n)).join('<br>')}</div>`
        : `<b>Kilitli harita</b><div class="dim">${mp.unlock.text}</div>`,
    );
  });
  M.querySelectorAll('[data-c]').forEach((c) => {
    const ch = CHARS[c.dataset.c],
      u = isCharUnlocked(c.dataset.c);
    c.onclick = () =>
      u &&
      go(() => {
        menuState.selC = c.dataset.c;
        meta.settings.char = menuState.selC;
        save(true);
        weaponScreen();
      });
    if (!u && !known()) {
      hov(c, '<b>???</b><div class="dim">Bu karakteri tanımak için ana menüden Karakterler sayfasını aç.</div>');
      return;
    }
    hov(
      c,
      `<b>${ch.icon} ${ch.name}</b><div class="dim">${ch.desc}</div><div><b>${ch.passive.name}:</b> ${ch.passive.text}</div>` +
        (u
          ? ''
          : `<div class="dim">Açmak için ${ch.cost} Ruh gerekir (şu an ${meta.souls || 0})</div>`),
    );
  });
  M.querySelectorAll('[data-w]').forEach((c) => {
    const id = c.dataset.w,
      w = WEAPONS[id];
    c.onclick = () =>
      isUnlocked(id) &&
      go(() => {
        menuState.selW = id;
        weaponScreen();
      });
    hov(
      c,
      isUnlocked(id)
        ? `<b>${w.name}</b><div class="dim">${w.desc}</div>`
        : `<b>Kilitli silah</b><div class="dim">${w.unlock.text}</div>`,
    );
  });
  const showH = () => {
    const h = meta.settings.heat;
    const en = getLang() === 'en';
    $('heatV').textContent = h
      ? (en
          ? 'Enemies +' +
            15 * h +
            '% health, +' +
            10 * h +
            '% damage · rewards +' +
            15 * h +
            '%' +
            (h >= 3 ? ' · 2 mutators' : '')
          : 'Düşman +%' +
            15 * h +
            ' can, +%' +
            10 * h +
            ' hasar · ödül +%' +
            15 * h +
            (h >= 3 ? ' · 2 mutatör' : '')) +
        (h >= 2 ? ' · ★★' : '') +
        (h >= 4 ? '★' : '')
      : en
        ? 'Normal difficulty · enough for ★'
        : 'Normal zorluk · ★ için yeterli';
    M.querySelectorAll('[data-h]').forEach((b) =>
      b.classList.toggle('on', +b.dataset.h === h),
    );
  };
  M.querySelectorAll('[data-h]').forEach((b) => {
    b.onclick = () => {
      meta.settings.heat = +b.dataset.h;
      sfx('click');
      showH();
    };
    hov(
      b,
      'Zorluk ' +
        b.dataset.h +
        (+b.dataset.h > maxH
          ? ' — kilitli: en yüksek açık zorlukta 15. tura ulaş'
          : ''),
    );
  });
  showH();
  $('mTree').onclick = () => go(treeScreen);
  hov($('mTree'), 'Boss Puanı ile kalıcı silah yetenekleri aç');
  $('mGo').onclick = () => {
    setTip(null);
    M.style.display = 'none';
    clearRun(); // yeni koşu: yarıda kalan kayıt silinir
    startRun(menuState.selW, { map: menuState.selM, char: menuState.selC });
  };
  pageTour('p_play');
}
