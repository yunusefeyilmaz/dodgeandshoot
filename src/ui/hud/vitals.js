import { state } from '../../core/state.js';
import { stat } from '../../core/stats.js';
import { CHARS } from '../../data/characters.js';
import { xpNeed } from '../../systems/run/rewards.js';
import { powerRating, fmtPower } from '../../systems/meta/progress.js';
import { $ } from './dom.js';
import { hudState } from './hudState.js';
import { drawPortrait } from '../../render/sprites.js';

// HP barı, XP barı, seviye rozeti, altın
export function updateVitals(p) {
  const mh = stat(p, 'maxHp');
  const hpPct = (100 * Math.max(0, p.hp)) / mh;
  $('hpf').style.width = hpPct + '%';
  $('hpt').textContent = Math.ceil(Math.max(0, p.hp)) + ' / ' + Math.ceil(mh);
  hudState.trailW = hpPct >= hudState.trailW ? hpPct : hudState.trailW + (hpPct - hudState.trailW) * 0.22;
  $('hpl').style.width = hudState.trailW + '%';
  $('hpf').parentElement.classList.toggle('low', hpPct < 30); // hasar izi: beyaz şerit yavaşça kapanır
  const need = xpNeed(),
    xpPct = Math.min(100, (100 * state.xp) / need);
  $('xpf').style.width = xpPct + '%';
  $('xpt').textContent = Math.floor(state.xp) + ' / ' + need;
  $('badge').style.setProperty('--xp', xpPct);
  if ($('bLv').textContent !== String(state.level)) {
    $('bLv').textContent = state.level;
    $('bLv').classList.remove('pop');
    void $('bLv').offsetWidth;
    $('bLv').classList.add('pop');
  }
  const ci = (CHARS[state.charId] || {}).icon || '🛡️';
  if ($('bIco').textContent !== ci) $('bIco').textContent = ci; // portre çizilemezse yedek
  $('badge').classList.toggle('port', drawPortrait($('bPort'), state.charId));
  const coins = '🪙 ' + state.coins; // yalnız değişince yaz (emoji→ikon dönüşümü her karede tetiklenmesin)
  if ($('coins').textContent !== coins) $('coins').textContent = coins;
}

// güç puanı (2 karede bir) ve değişim oku
export function updatePower(p) {
  if (hudState.frame % 2 === 0) {
    const pw = powerRating(p);
    if (pw !== hudState.lastPw) {
      const d = pw - hudState.lastPw;
      if (hudState.lastPw && Math.abs(d) >= Math.max(1, hudState.lastPw * 0.005)) {
        const el = $('pwrD');
        el.textContent = (d > 0 ? '▲ +' : '▼ ') + fmtPower(Math.abs(d));
        el.className = d > 0 ? 'up' : 'down';
        void el.offsetWidth;
        el.classList.add('show');
      }
      hudState.lastPw = pw;
      state.power = pw;
      state.bestPower = Math.max(state.bestPower || 0, pw);
      $('pwrN').textContent = fmtPower(pw);
    }
  }
}
