import { state } from '../../core/state.js';
import { stat } from '../../core/stats.js';
import { LABELS, fmtStat } from '../../core/labels.js';
import { BASE } from '../../core/entity.js';
import { powerRating, fmtPower } from '../../systems/meta/progress.js';
import { $, open } from './dom.js';
import { hudState } from './hudState.js';
import { STAT_GLYPHS } from './statGlyphs.js';
import { STAT_KEYS, updateStatIcons } from './status.js';

// istatistik paneli: 10 karede bir yeniden çizilir, ikonlar panel açıkken her kare
export function updateStatPanel(p) {
  if (hudState.frame % 10 === 0 && open('stat')) {
    const G = [
      [
        '⚔️',
        'SALDIRI',
        [
          'ad',
          'ap',
          'attackSpeed',
          'haste',
          'critChance',
          'critDmg',
          'damage',
          'backstab',
          'armorPen',
          'lethality',
          'magicPen',
          'magicFlat',
        ],
      ],
      [
        '🛡️',
        'SAVUNMA',
        ['maxHp', 'armor', 'mr', 'regen', 'lifesteal', 'omnivamp'],
      ],
      [
        '💨',
        'HAREKET & ŞANS',
        ['speed', 'magnet', 'luck', 'knockback', 'dashCharges'],
      ],
      [
        '✨',
        'EFEKTLER',
        STAT_KEYS.filter((k) =>
          [
            'poison',
            'chain',
            'slow',
            'voidShred',
            'effPower',
            'resPen',
            'blast',
            'blastPower',
            'blastRadius',
            'blastCount',
          ].includes(k),
        ),
      ],
    ];
    const sec = ([ic, nm, ks]) =>
      '<div class="sgrp"><h5>' +
      ic +
      ' ' +
      nm +
      '</h5>' +
      ks
        .filter((k) => LABELS[k])
        .map((k) => {
          const v = stat(p, k),
            ch = Math.abs(v - BASE[k]) > 1e-9;
          return (
            '<div class="srow' +
            (ch ? ' up' : '') +
            '" data-k="' +
            k +
            '"><span data-k="' +
            k +
            '">' +
            (STAT_GLYPHS[k] || '') +
            ' ' +
            LABELS[k] +
            '</span><b data-k="' +
            k +
            '">' +
            fmtStat(k, v) +
            '</b></div>'
          );
        })
        .join('') +
      '</div>';
    $('statGrid').innerHTML =
      '<div class="pwrcard"><em>⚡</em><div><small>GÜÇ PUANI</small><b>' +
      fmtPower(powerRating(p)) +
      '</b></div><div class="r"><small>BU KOŞUDA EN YÜKSEK</small><b>' +
      fmtPower(state.bestPower || 0) +
      '</b></div></div>' +
      G.map(sec).join('');
  }
  if (open('stat')) updateStatIcons();
}
