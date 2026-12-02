import { pageTour } from '../tutorial.js';
import { M, $, go, back } from './helpers.js';
import { menuState } from './menuState.js';
import { guideList, tipOf } from '../../data/tips.js';
import { mainScreen } from './home.js';

export function guideScreen() {
  const GUIDE = guideList();
  M.innerHTML = `<div class="mwrap wide"><div class="mhead">${back}<h2>Rehber</h2></div><div class="cdet"><div style="flex:0 0 220px;min-width:180px">${GUIDE.map((g, i) => `<button class="big" data-g="${i}" style="display:block;width:100%;margin:3px 0;${i === menuState.guideI ? 'border-color:#e8c878' : ''}">${g.t}</button>`).join('')}</div>
    <div style="flex:2;min-width:280px"><h3 style="margin-top:0">${GUIDE[menuState.guideI].t}</h3>${GUIDE[menuState.guideI].b()}</div></div>
    <div class="sh2">İPUÇLARI</div><div class="dim">${[0, 1, 2].map((k) => '💡 ' + tipOf(menuState.guideI * 3 + k + 3)).join('<br>')}</div></div>`;
  $('mBack').onclick = () => go(mainScreen);
  M.querySelectorAll('[data-g]').forEach(
    (b) =>
      (b.onclick = () =>
        go(() => {
          menuState.guideI = +b.dataset.g;
          guideScreen();
        })),
  );
  pageTour('p_guide');
}
