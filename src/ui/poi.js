import { RARITIES } from '../core/rarity.js';
import { showOverlay, hideOverlay, btn } from './overlay.js';
import { itemIconHtml } from './pixelIcons.js';
import { partLines } from './tooltip.js';

const el = (tag, cls, html) => {
  const d = document.createElement(tag);
  if (cls) d.className = cls;
  if (html != null) d.innerHTML = html;
  return d;
};

// Sunak: iki anlaşma kartı (bedel → ödül) + reddet
export function openAltar(deals, pick) {
  const row = el('div', 'poiRow');
  deals.forEach((d, i) => {
    const [cost, gain] = d.desc.split('→').map((s) => s.trim());
    const c = el(
      'button',
      'dealCard',
      '<span class="dc-ico">' + (d.icon || '🔮') + '</span>' +
        '<b class="dc-name">' + d.name + '</b>' +
        '<div class="dc-row dc-cost"><small>Bedel</small>' + cost + '</div>' +
        '<div class="dc-row dc-gain"><small>Ödül</small>' + (gain || '') + '</div>',
    );
    c.style.setProperty('--i', i);
    c.disabled = !!d.disabled;
    c.onclick = () => {
      hideOverlay();
      pick(d);
    };
    row.appendChild(c);
  });
  const no = btn('Reddet', hideOverlay);
  no.className = 'poiLeave';
  showOverlay(
    'Sunak',
    [row, no],
    'altar',
    'Kanla mühürlenen bir anlaşma seç — ya da hiçbir şey vermeden git.',
  );
}

// Gezgin tüccar: api = {coins, buy(i), heal(), reroll(), healPrice, rerollPrice}
export function openMerchant(q, api) {
  const draw = () => {
    const coins = api.coins(),
      row = el('div', 'poiRow');
    q.stock.forEach((s, i) => {
      const r = RARITIES[s.def.rarity],
        can = !s.sold && coins >= s.price;
      let stats = '';
      try {
        stats = partLines(s.def.build({ def: s.def, kills: 0 }));
      } catch (e) {}
      const c = el(
        'div',
        'shopCard t' + r.tier + (s.sold ? ' sold' : ''),
        '<span class="sc-ico">' + itemIconHtml(s.def) + '</span>' +
          '<small class="sc-rar">' + r.name + '</small>' +
          '<b class="sc-name">' + s.def.name + '</b>' +
          '<div class="sc-stats">' + stats + '</div>' +
          (s.def.desc ? '<div class="sc-desc dim">' + s.def.desc + '</div>' : ''),
      );
      c.style.setProperty('--c', r.col);
      c.style.setProperty('--i', i);
      const buy = btn(
        s.sold ? 'Satıldı' : '🪙 ' + s.price,
        () => {
          api.buy(i);
          draw();
        },
        !can,
      );
      buy.className = 'sc-buy' + (!s.sold && !can ? ' poor' : '');
      c.appendChild(buy);
      row.appendChild(c);
    });
    const svc = el('div', 'poiSvc');
    const service = (icon, name, desc, price, fn) => {
      const b = btn(
        '<span class="sv-ico">' + icon + '</span><span><b>' + name + '</b><small>' + desc + '</small></span><em>🪙 ' + price + '</em>',
        () => {
          fn();
          draw();
        },
        coins < price,
      );
      b.className = 'svcBtn' + (coins < price ? ' poor' : '');
      return b;
    };
    svc.append(
      service('❤️', 'Can iksiri', "Canın %50'si yenilenir", api.healPrice(), api.heal),
      service('🔄', 'Stoğu yenile', 'Yeni eşyalar getirir', api.rerollPrice(), api.reroll),
    );
    const close = btn('Kapat', hideOverlay);
    close.className = 'poiLeave';
    showOverlay(
      'Gezgin Tüccar',
      [el('div', 'poiPurse', '🪙 <b>' + coins + '</b> altın'), row, svc, close],
      'merchant',
    );
  };
  draw();
}
