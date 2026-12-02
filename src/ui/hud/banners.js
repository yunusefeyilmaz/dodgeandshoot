import { state } from '../../core/state.js';
import { ABILITIES } from '../../data/abilities.js';
import { tipOf } from '../../data/tips.js';
import { $ } from './dom.js';

export function showBanners() {
  // TUR n / TAMAMLANDI / BOSS / SEVİYE banner'ları
  while (state.bannerQ.length) {
    const b = state.bannerQ.shift(),
      d = document.createElement('div');
    d.className = 'bn ' + (b.kind || 'wave');
    d.innerHTML =
      '<b>' + b.text + '</b>' + (b.sub ? '<span>' + b.sub + '</span>' : '');
    $('banners').appendChild(d);
    setTimeout(() => d.remove(), 2600);
  }
}
const fmtTime = (s) =>
  Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
export function summaryEl() {
  // koşu özeti: istatistikler + en çok hasar veren skiller
  const d = document.createElement('div'),
    p = state.player,
    top = Object.entries(state.abStats)
      .sort((a, b) => b[1].dmg - a[1].dmg)
      .slice(0, 5),
    mx = top.length ? top[0][1].dmg || 1 : 1;
  d.className = 'sum';
  d.innerHTML =
    '<div class="sg2">' +
    [
      ['Ulaşılan tur', state.wave.n],
      ['Öldürme', state.kills],
      ['En iyi seri', state.bestStreakRun || 0],
      ['Seviye', state.level],
      ['Süre', fmtTime(state.runTime || 0)],
      ['Kart', state.picked.length],
      ['Yenilen boss', state.bossKillsRun || 0],
      ['Sınıf / Yoldaş', p.classes.length + ' / ' + state.pets.length],
    ]
      .map(([k, v]) => '<span>' + k + '</span><b>' + v + '</b>')
      .join('') +
    '</div>' +
    (top.length
      ? '<div class="sh">EN ÇOK HASAR VEREN</div>' +
        top
          .map(
            ([id, s]) =>
              '<div class="bar2"><i style="width:' +
              (100 * s.dmg) / mx +
              '%"></i><span>' +
              ((ABILITIES[id] && ABILITIES[id].name) ||
                (id === 'orbit' ? 'Tırpanlar' : id)) +
              '</span><b>' +
              Math.round(s.dmg).toLocaleString('tr') +
              '</b></div>',
          )
          .join('')
      : '');
  if (state.lastGain)
    d.innerHTML +=
      '<div class="sh">KALICI İLERLEME</div><div class="sg2"><span>Kazanılan Ruh</span><b>+' +
      state.lastGain.souls +
      '</b><span>Karakter Deneyimi</span><b>+' +
      state.lastGain.xp +
      (state.lastGain.up ? ' · SEVİYE ATLADI ×' + state.lastGain.up : '') +
      '</b></div>';
  d.innerHTML +=
    '<div class="dim" style="margin-top:8px">💡 ' +
    tipOf((Math.random() * 99) | 0) +
    '</div>';
  return d;
}
