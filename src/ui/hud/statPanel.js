import { state } from '../../core/state.js';
import { stat } from '../../core/stats.js';
import { LABELS, fmtStat } from '../../core/labels.js';
import { BASE } from '../../core/entity.js';
import { powerRating, fmtPower } from '../../systems/meta/progress.js';
import { $, open } from './dom.js';
import { hudState } from './hudState.js';
import { STAT_GLYPHS } from './statGlyphs.js';
import { STAT_KEYS, updateStatIcons } from './status.js';
import { abStatsHtml } from '../icons.js';
import { partLines } from '../tooltip.js';
import { abProgress } from '../../systems/player/abProgress.js';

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
      G.map(sec).join('') +
      weaponSec(p) +
      menuSec(p);
  }
  if (open('stat')) updateStatIcons();
}

// silaha özel (etiketli) değerler: menü silah ağacı / kılıç geliştirmeleri burada görünür
function weaponSec(p) {
  const w = p.abilities.find((a) => a.tags.includes('Weapon'));
  if (!w) return '';
  const h = abStatsHtml(w, p);
  const evo = abProgress(w).evo;
  return h ? '<div class="sgrp"><h5>🗡️ SİLAH: ' + (evo ? evo.name + ' ★' : w.name) + '</h5>' + h + '</div>' : '';
}
// ana menüden gelen kalıcı güçlendirmeler (hesap rütbesi, silah/karakter ağacı, yıldız ödülleri)
function menuSec(p) {
  const nz = (m) => (m.op === 'mul' ? m.value !== 1 : m.value !== 0);
  const l = p.parts.filter((pt) => pt.src && pt.src.includes('(menü)') && pt.mods && pt.mods.some(nz));
  if (!l.length) return '';
  return (
    '<div class="sgrp"><h5>🏅 MENÜ GÜÇLENDİRMELERİ</h5>' +
    l.map((pt) => '<div><small style="color:#e0b040">' + pt.src.replace(' (menü)', '') + '</small>' + partLines({ mods: pt.mods.filter(nz) }) + '</div>').join('') +
    '</div>'
  );
}
