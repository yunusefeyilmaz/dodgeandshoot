import { pageTour } from '../tutorial.js';
import { M, $, go, back, stars } from './helpers.js';
import { sfx } from '../../core/audio.js';
import { MAP_LIST } from '../../data/maps.js';
import {
  mapState,
  starsEarned,
  starPoints,
  STAR_PERKS,
  hasPerk,
  buyPerk,
  resetPerks,
} from '../../systems/meta/campaign.js';
import { mainScreen } from './home.js';

export function starsScreen() {
  M.innerHTML = `<div class="mwrap wide"><div class="mhead">${back}<h2>Yıldız Yetenekleri</h2><div class="sub">Kullanılabilir: <b>${starPoints()}</b> ★ (toplam ${starsEarned()})</div></div>
    <div class="dim">Her harita 3 yıldız verir: ★ haritayı bitir · ★★ Zorluk 2+ ile bitir · ★★★ Zorluk 4+ ile bitir. Yıldızlar kalıcı yetenek satın almak için harcanır.</div>
    <div class="wlist">${MAP_LIST.map((mp) => `<div class="wcard"><div class="ico">${mp.icon}</div><b>${mp.name}</b><div>${stars(mapState(mp.id).stars)}</div></div>`).join('')}</div>
    <div class="treehead"><b>Yetenekler</b><button id="pReset">Yıldızları geri al</button></div>
    <div class="wlist">${STAR_PERKS.map((p) => `<div class="wcard perk ${hasPerk(p.id) ? 'have' : starPoints() >= p.cost ? 'buy' : ''}" data-p="${p.id}"><div class="ico">${p.icon}</div><b>${p.name}</b><small>${p.desc}</small><small>${hasPerk(p.id) ? 'Açık ✓' : p.cost + ' ★'}</small></div>`).join('')}</div></div>`;
  $('mBack').onclick = () => go(mainScreen);
  $('pReset').onclick = () =>
    go(() => {
      resetPerks();
      starsScreen();
    });
  M.querySelectorAll('[data-p]').forEach((e) => {
    e.onclick = () => {
      if (buyPerk(e.dataset.p)) {
        sfx('click');
        go(starsScreen);
      }
    };
  });
  pageTour('p_stars');
}
