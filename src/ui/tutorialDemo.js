// ÖĞRETİCİ DEMOLARI: konuşma kutusunun içinde dönen küçük animasyonlu sahne (video yerine saf CSS).
// Hep aynı koreografi (css/6-tutorial.css .tdemo): imleç yuvaya gelir → bilgi kutusu açılır (statlar) →
// tıklar (yuva seçilir) → düğme belirir → imleç düğmeye basar → sonuç yazısı yükselir.
// Sahnede oyuncunun GERÇEK eşyası / yoldaşı / sınıfı gösterilir; yoksa örnek kullanılır.
import { state } from '../core/state.js';
import { RARITIES } from '../core/rarity.js';
import { CLASSES } from '../data/classes.js';
import { PETS } from '../data/pets.js';
import { CLASS_GLYPH } from './icons.js';
import { itemIconHtml } from './pixelIcons.js';

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

function scene(k) {
  if (k === 'inv') {
    const it = state.inventory.find(Boolean),
      r = it ? RARITIES[it.def.rarity] : RARITIES.common;
    return {
      slots: [it ? itemIconHtml(it.def) : '🗡️', '', '', '', ''],
      col: r.col,
      name: it ? it.def.name : 'Eşya',
      line: r.name,
      line2: document.body.classList.contains('touch') ? 'Dokun: statlarını gör' : 'Üstüne gel: statlarını gör',
      btn: 'Sat',
      res: '+' + r.sell + ' altın',
    };
  }
  if (k === 'pet') {
    const pt = state.pets[0],
      d = pt && PETS[pt.petId];
    return {
      slots: [d ? d.icon : '🐾', '', ''],
      col: '#7ed07e',
      name: d ? d.name : 'Yoldaş',
      line: 'Seninle savaşır, seviye atlar',
      line2: 'Yetenek yuvaları kartlarla dolar',
      btn: 'Bırak',
      res: 'Yuva boşaldı',
    };
  }
  if (k === 'cls') {
    const id = state.player.classes[0],
      c = id && CLASSES[id];
    return {
      slots: [c ? CLASS_GLYPH[id] || '✦' : '🎭', ''],
      col: c ? RARITIES[c.rarity].col : '#b86bff',
      name: c ? c.name : 'Sınıf',
      line: 'Kalıcı bonus + silah sinerjisi',
      line2: 'İki sınıf birleşince kombo açılır',
      btn: 'Bırak',
      res: 'Yuva boşaldı',
    };
  }
  // shop
  return {
    slots: ['⚔️', '❤️', '👟'],
    col: '#ffd84f',
    name: 'Saldırı Gücü',
    line: 'Şu an 10 → sonra 14',
    line2: 'Dallar sırayla açılır',
    btn: '🪙 20 · Satın al',
    res: 'Sv 1 ✓',
    shop: true,
  };
}

export function demoHtml(k) {
  const s = scene(k);
  return (
    `<div class="tdemo ${s.shop ? 'shop' : ''}" style="--c:${s.col}">` +
    `<div class="ds-row">${s.slots.map((h, i) => `<i class="ds${i === 0 ? ' t' : ''}${h ? ' has' : ''}">${h}</i>`).join('')}</div>` +
    `<div class="dtip"><b>${esc(s.name)}</b><span>${esc(s.line)}</span><small>${esc(s.line2)}</small></div>` +
    `<div class="dbtn">${esc(s.btn)}</div><div class="dres">${esc(s.res)}</div><i class="tcur"></i></div>`
  );
}
