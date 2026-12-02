import { state } from '../../core/state.js';
import { stat } from '../../core/stats.js';
import { RARITIES } from '../../core/rarity.js';
import { WEAPONS } from '../../data/weapons.js';
import { CARDS } from '../../data/cards.js';
import { dashState, dashRecharge } from '../../systems/player/dash.js';
import { syncIcons, glyphOf, abTip, cardTip, cardGlyph } from '../icons.js';
import { $ } from './dom.js';

export const STAT_KEYS = [
  'ad',
  'ap',
  'attackSpeed',
  'haste',
  'critChance',
  'critDmg',
  'armor',
  'mr',
  'armorPen',
  'lethality',
  'magicPen',
  'magicFlat',
  'maxHp',
  'regen',
  'lifesteal',
  'omnivamp',
  'speed',
  'magnet',
  'luck',
  'backstab',
  'damage',
  'knockback',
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
  'dashCharges',
  'dashCdMul',
  'dashIframe',
];

// Durum ikonları (zehir, yavaşlama, zırh kırma, sersemletme): oyuncu ve hedef için ortak
export function statusItems(e) {
  const L = [],
    z = e.poison,
    sl = e.slow,
    sh = e.shred;
  if (z)
    L.push({
      id: 'poison',
      glyph: '☠️',
      col: '#e05a5a',
      frac: z.t / 3,
      text: '',
      tip: () =>
        '<b style="color:#6be04a">Zehir</b><div class="dim">' +
        z.dps.toFixed(1) +
        ' hasar/sn · savunmayı yok sayar</div>',
    });
  if (sl)
    L.push({
      id: 'slow',
      glyph: '🐌',
      col: '#e05a5a',
      frac: sl.t / 1.5,
      text: '',
      tip: () =>
        '<b style="color:#6fd3ff">Yavaşlama</b><div class="dim">Hareket hızı %' +
        Math.round(sl.v * 100) +
        ' düştü</div>',
    });
  if (sh)
    L.push({
      id: 'shred',
      glyph: '💔',
      col: '#e05a5a',
      frac: sh.t / 4,
      text: '',
      tip: () =>
        '<b style="color:#c05bff">Boşluk Aşındırma</b><div class="dim">Zırh ve büyü direnci %' +
        Math.round(sh.v * 100) +
        ' düştü</div>',
    });
  if (e.stun > 0)
    L.push({
      id: 'stun',
      glyph: '💫',
      col: '#e05a5a',
      frac: Math.min(1, e.stun),
      text: '',
      tip: () =>
        '<b style="color:#ffd84f">Sersemletme</b><div class="dim">Hareket edemiyor ve yetenek kullanamıyor</div>',
    });
  return L;
}
// Statlar paneli alt kısmı: silah / skiller / kartlar ikon olarak, hover'da ne yaptığı, hasarı, öldürme'i
export function updateStatIcons() {
  const p = state.player,
    w = WEAPONS[state.weapon];
  syncIcons(
    $('stW'),
    w
      ? [
          {
            id: 'w',
            glyph: glyphOf(w.ability),
            col: '#e0b040',
            frac: 0,
            text: '',
            tip: () =>
              '<b>' +
              w.name +
              '</b><div class="dim">' +
              w.desc +
              '</div>' +
              abTip(w.ability, p),
          },
        ]
      : [],
  );
  syncIcons(
    $('stS'),
    p.abilities
      .filter((a) => !(w && a === w.ability))
      .map((ab) => ({
        id: ab.id,
        glyph: glyphOf(ab),
        col: ab.dmgType === 'magic' ? '#6fb4ff' : '#e8e6df',
        frac: 0,
        text: '',
        tip: () => abTip(ab, p),
      })),
  );
  syncIcons(
    $('stC'),
    [...new Set(state.picked)].map((n) => {
      const c = CARDS.find((x) => x.name === n),
        cnt = state.picked.filter((x) => x === n).length;
      return {
        id: n,
        glyph: cardGlyph(c),
        col: RARITIES[(c && c.rarity) || 'common'].col,
        frac: 0,
        text: cnt > 1 ? cnt : '',
        tip: () => cardTip(n),
      };
    }),
  );
}

// Dash ikonu (skill barının başında): dolum taraması + kalan hak
export const dashItem = (p) => {
  const d = dashState(p),
    mx = Math.round(stat(p, 'dashCharges')),
    rt = dashRecharge(p);
  return {
    id: 'dash',
    glyph: '💨',
    col: '#5cc8ff',
    frac: d.charges < mx ? Math.max(0, d.t) / rt : 0,
    text: d.charges + '/' + mx,
    tip: () =>
      '<b>Dash</b> <small>Shift</small><div class="dim">Kısa mesafe atılır ve ~' +
      stat(p, 'dashIframe').toFixed(2) +
      ' sn dokunulmaz olursun.</div><div>Dolum: <b>' +
      rt.toFixed(1) +
      ' sn</b> · Hak: <b>' +
      d.charges +
      '/' +
      mx +
      '</b></div><div class="dim">Bir saldırı değmeden hemen önce dash atarsan <b>MÜKEMMEL KAÇIŞ</b>: saldırı hızı + hareket hızı güçlendirme\'ı.</div>',
  };
};
