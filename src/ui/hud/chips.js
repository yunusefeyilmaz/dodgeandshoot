import { state } from '../../core/state.js';
import { SYN, AT } from '../../systems/player/synergy.js';
import { setTip } from '../tooltip.js';
import { $ } from './dom.js';
import { hudState } from './hudState.js';

// tehdit çarpanı çipi
export function updateAdaptChip() {
  const ac = $('adaptChip'),
    th =
      Math.round(
        (state.adapt || 1) * (1 + ((state.adaptD || 1) - 1) * 0.5) * 100,
      ) / 100;
  if (ac._v !== th) {
    ac._v = th;
    ac.style.display = th <= 0.95 || th >= 1.05 ? 'inline-flex' : 'none';
    ac.textContent = th < 1 ? '♥ Yardım ×' + th.toFixed(2) : '☠ Tehdit ×' + th.toFixed(2);
    ac.className = 'chip' + (th >= 1.6 ? ' hot' : '');
  }
  if (!ac._b) {
    ac._b = 1;
    ac.onmouseenter = () =>
      setTip(
        () =>
          '<b>📊 Uyarlanabilir zorluk</b><div class="dim">Düşmanların çoğunu tek vuruşta deviriyorsan düşmanlar her tur biraz güçlenir; zorlanırsan biraz zayıflar. Değişim yavaştır, güçlendiğini yine hissedersin. Erken turlarda tek atmak serbest, ilerledikçe tek vuruşta ölen düşman azalır. Boss sonrası 2 tur zorluk artmaz.</div>',
      );
    ac.onmouseleave = () => setTip(null);
  }
}

// görev listesi kahraman bloğunun altında akar
export function positionQuests() {
  const tl = $('tl'),
    q = $('quests');
  if (tl && q) {
    const y = Math.round(tl.getBoundingClientRect().bottom + 12);
    if (q._y !== y) {
      q._y = y;
      q.style.top = y + 'px';
    }
  }
}

// koşu hedefleri listesi
export function updateGoals() {
  const gs = state.goals || [],
    sg = gs.map((g) => g.cur + (g.done ? 'd' : '')).join(',');
  if (sg !== hudState.lastGoals) {
    hudState.lastGoals = sg;
    $('goals').innerHTML = gs.length
      ? '<h6>🎯 HEDEFLER</h6>' +
        gs
          .map(
            (g) =>
              '<div class="goal t' +
              g.tier +
              (g.done ? ' done' : '') +
              '"><span>' +
              (g.done ? '✔ ' : '') +
              g.text +
              '</span><b>' +
              (g.done
                ? '+' + g.reward + ' Ruh'
                : Math.floor(g.cur) + '/' + g.t) +
              '</b><i><u style="width:' +
              (100 * g.cur) / g.t +
              '%"></u></i></div>',
          )
          .join('')
      : '';
  }
}

// güç puanı tooltip'i (bir kez bağlanır)
export function bindPowerTip() {
  const pw = $('pwr');
  if (!pw._b) {
    pw._b = 1;
    pw.onmouseenter = () =>
      setTip(
        () =>
          '<b>⚡ Güç Puanı</b><div class="dim">Saldırı gücünün ve dayanıklılığının tek sayıda özeti. Her kart, eşya ve yükseltme bunu artırır. Rakam yükseldikçe güçleniyorsun!</div>',
      );
    pw.onmouseleave = () => setTip(null);
  }
}

// sinerji çipleri (synSig değişince yeniden çizilir)
export function updateSynergies() {
  if (state.synSig !== hudState.lastSyn) {
    hudState.lastSyn = state.synSig;
    const sb = $('syn');
    if (!sb._b) {
      sb._b = 1;
      sb.onmouseover = (e) => {
        const c = e.target.closest('[data-t]');
        setTip(
          c
            ? () => {
                const t = c.dataset.t,
                  S = SYN[t],
                  s = (state.syn || {})[t] || { n: 0, tier: 0 };
                return (
                  '<b style="color:' +
                  S.col +
                  '">' +
                  S.icon +
                  ' ' +
                  S.name +
                  ' bağı</b> <small>' +
                  s.n +
                  ' kart</small>' +
                  S.txt
                    .map(
                      (x, k) =>
                        '<div style="margin-top:3px;color:' +
                        (s.tier > k ? '#9be7a0' : '#8a8498') +
                        '">' +
                        (s.tier > k ? '✔' : '○') +
                        ' <b>' +
                        AT[k] +
                        ' kart:</b> ' +
                        x +
                        '</div>',
                    )
                    .join('')
                );
              }
            : null,
        );
      };
      sb.onmouseleave = () => setTip(null);
    }
    sb.innerHTML = Object.entries(state.syn || {})
      .sort((a, b) => b[1].n - a[1].n)
      .map(
        ([t, s]) =>
          '<span class="synchip" data-t="' +
          t +
          '" style="--tc:' +
          SYN[t].col +
          '"><em>' +
          SYN[t].icon +
          '</em><b>' +
          s.n +
          '</b><i>' +
          AT.map(
            (a, k) => '<u class="' + (s.tier > k ? 'on' : '') + '"></u>',
          ).join('') +
          '</i></span>',
      )
      .join('');
  }
}
