import { state } from '../../core/state.js';
import { stat } from '../../core/stats.js';
import { LABELS, fmtStat } from '../../core/labels.js';
import { BASE } from '../../core/entity.js';
import { syncIcons } from '../icons.js';
import { $ } from './dom.js';
import { STAT_KEYS, statusItems } from './status.js';

export function updateTarget() {
  const t = state.target,
    box = $('tgt');
  if (!t || t.hp <= 0 || t.under || !state.ents.includes(t)) {
    state.target = null;
    box.style.display = 'none';
    return;
  }
  box.style.display = 'block';
  $('tn').textContent = t.name || '?';
  $('tf').style.width = (100 * Math.max(0, t.hp)) / (t.hpMax || 1) + '%';
  $('tt').textContent = Math.ceil(t.hp) + ' / ' + Math.ceil(t.hpMax || 0);
  const sh = 1 - (t.shred ? t.shred.v : 0),
    R = t.res || {},
    pc = (v) => Math.round((v || 0) * 100);
  const rows = STAT_KEYS.filter(
    (k) => Math.abs(stat(t, k) - BASE[k]) > 1e-9 || k === 'armor' || k === 'mr',
  )
    .map(
      (k) =>
        '<span data-k="' +
        k +
        '">' +
        LABELS[k] +
        '</span><b data-k="' +
        k +
        '">' +
        fmtStat(k, stat(t, k) * (k === 'armor' || k === 'mr' ? sh : 1)) +
        '</b>',
    )
    .join('');
  const html =
    '<div class="sg">' +
    rows +
    '</div>Hasar Azaltma %' +
    pc(t.dr) +
    '<br>Efekt Direnci: yavaşlatma %' +
    pc(R.slow) +
    ' · zehir %' +
    pc(R.poison) +
    ' · boşluk %' +
    pc(R.void) +
    ' · zincir %' +
    pc(R.chain) +
    (t.abilities.length
      ? '<br>Yetenekler: ' + t.abilities.map((a) => a.name).join(', ')
      : '') +
    (t.absorb
      ? '<br><b style="color:#6fd36f">Emer: ' +
        t.absorb
          .map(
            (x) =>
              ({
                Fire: 'Ateş',
                Ice: 'Buz',
                Poison: 'Zehir',
                Lightning: 'Yıldırım',
              })[x] || x,
          )
          .join(', ') +
        ' (can yeniler)</b>'
      : '');
  if (html !== box._h) {
    box._h = html;
    $('ts').innerHTML = html;
  }
  syncIcons($('te'), statusItems(t));
}
