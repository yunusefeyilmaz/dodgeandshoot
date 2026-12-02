import { pageTour } from '../tutorial.js';
import { M, $, go, back, fmtT } from './helpers.js';
import { meta } from '../../core/save.js';
import { BOSSES } from '../../data/enemies.js';
import { points } from '../../systems/meta/bossTree.js';
import { mainScreen } from './home.js';

export function statScreen() {
  const s = meta.stats,
    bn = (i) => BOSSES[i % BOSSES.length].name;
  const rows = [
    ['Toplam öldürme', s.kills],
    ['En iyi tur', s.bestWave],
    ['En iyi seri', s.bestStreak],
    ['Tek oyunda en çok öldürme', s.mostKills],
    ['Oynanan oyun', s.runs],
    ['Ölüm', s.deaths],
    ['Toplam süre', fmtT(s.time)],
    ['Toplam altın', s.coins],
    ['Toplam hasar', Math.round(s.damage).toLocaleString('tr')],
    [
      'Ulaşılan en son boss',
      s.bossReached ? bn(s.bossReached - 1) + ' (#' + s.bossReached + ')' : '—',
    ],
    ['Yenilen farklı boss', meta.bossesDefeated.length + ' / ' + BOSSES.length],
    ['Boss Puanı', points()],
  ];
  M.innerHTML = `<div class="mwrap wide"><div class="mhead">${back}<h2>İstatistikler</h2></div>
    <div class="sgrid">${rows.map(([k, v]) => `<div class="srow"><span>${k}</span><b>${v}</b></div>`).join('')}</div>
    <h3 style="margin:14px 0 4px">Bosslar</h3><div class="grid">${BOSSES.map(
      (b, i) => {
        const k = s.bossKills[b.name] || 0,
          r = s.bossReached >= i + 1;
        return `<div class="tile ${k || r ? '' : 'lock'}" style="--c:${b.col}"><b>${k || r ? b.name : '🔒 ???'}</b><small>${k ? 'Yenildi ×' + k : r ? 'Ulaşıldı (tur ' + (i + 1) * 5 + ')' : 'Tur ' + (i + 1) * 5}</small></div>`;
      },
    ).join('')}</div></div>`;
  $('mBack').onclick = () => go(mainScreen);
  pageTour('p_stat');
}
