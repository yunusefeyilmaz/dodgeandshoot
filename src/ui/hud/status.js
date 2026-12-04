import { state } from '../../core/state.js';
import { inSeal } from '../../systems/boss/patterns.js';
import { stat } from '../../core/stats.js';
import { RARITIES } from '../../core/rarity.js';
import { WEAPONS } from '../../data/weapons.js';
import { CARDS } from '../../data/cards.js';
import { dashState, dashRecharge } from '../../systems/player/dash.js';
import { syncIcons, glyphOf, abTip, cardTip, cardGlyph } from '../icons.js';
import { $ } from './dom.js';
import { keyOf, keyName } from '../../core/keymap.js';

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
      '<b>Atılma</b>' +
      (document.body.classList.contains('touch') ? '' : ' <small>' + keyName(keyOf('dash')) + '</small>') +
      '<div class="dim">Kısa mesafe atılır ve ~' +
      stat(p, 'dashIframe').toFixed(2) +
      ' sn dokunulmaz olursun.</div><div>Dolum: <b>' +
      rt.toFixed(1) +
      ' sn</b> · Hak: <b>' +
      d.charges +
      '/' +
      mx +
      '</b></div><div class="dim">Bir saldırı değmeden hemen önce atılırsan <b>MÜKEMMEL KAÇIŞ</b>: saldırı hızı + hareket hızı güçlendirmesi.</div>',
  };
};

// Bossun oyuncuya uyguladığı arena etkileri (sol buff barı): ters kontrol, karanlık, çekim, baskı alanı…
const bad = (id, glyph, name, desc, frac = 0, text = '') => ({
  id,
  glyph,
  col: '#e05a5a',
  frac,
  text,
  tip: () => '<b style="color:#ff6a6a">' + name + '</b> <small>boss etkisi</small><div class="dim">' + desc + '</div>',
});
export function bossEffectItems(p) {
  const L = [],
    A = state.arena || {};
  if (state.reverse > 0)
    L.push(bad('rev', '🔄', 'Kızıl Rüya: Ters Kontrol', 'Yön tuşların ters çalışıyor. Atılmak büyüyü bozar.', state.reverse / 3, Math.ceil(state.reverse)));
  if (A.dark) {
    const lit = A.dark.lights.some((l) => Math.hypot(l.x - p.x, l.y - p.y) < l.r);
    L.push(bad('dark', '🌑', 'Karanlık', lit ? 'Işık çemberindesin: güvendesin.' : 'Işık çemberi dışında can eriyor! Bir ışık çemberine gir.', A.dark.t / 6, Math.ceil(A.dark.t)));
  }
  if (A.ring && Math.hypot(A.ring.x - p.x, A.ring.y - p.y) > A.ring.r)
    L.push(bad('ring', '⏱️', 'Çöken Zaman', 'Çemberin dışındasın: can eriyor! Çemberin içine dön.'));
  const sl = (A.seals || []).find((s) => inSeal(s, p));
  if (sl) L.push(bad('seal', '🔒', 'Mühürlü Bölge', 'Kapatılmış bir dilimdesin: can eriyor! Renkli dilimin dışına çık.', sl.t / sl.max, Math.ceil(sl.t)));
  if (A.wind) L.push(bad('wind', '🌪️', 'Rüzgar', 'Rüzgar seni sürekli itiyor. Atılarak karşı koy.'));
  for (const e of state.ents) {
    if (!e.boss || e.hp <= 0 || !e.ar) continue;
    if (e.arena === 'gravity' && e.ar.m === 'pull')
      L.push(bad('grav', '🧲', 'İtme Dalgası: Çekim', 'Bossa doğru çekiliyorsun; ardından patlama gelir. Atılarak kurtul.', e.ar.pt / 2.6, Math.ceil(e.ar.pt)));
    if (e.arena === 'aura' && e.ar.R && Math.hypot(e.x - p.x, e.y - p.y) < e.ar.R)
      L.push(bad('aura', '💢', 'Savaş Aurası', 'Bossa çok yakınsın: canın eriyor. Uzaklaş.'));
  }
  const z = (state.zones || []).find((z) => z.team === 'e' && Math.hypot(z.x - p.x, z.y - p.y) < z.r + p.r);
  if (z) L.push(bad('zone', z.pull ? '🌀' : '🔥', z.pull ? 'Çeken Çukur' : 'Tehlikeli Zemin', (z.pull ? 'Çukur seni içine çekiyor ve yavaşlatıyor. ' : '') + 'Üstünde durdukça hasar alırsın. Alandan çık.'));
  return L;
}
