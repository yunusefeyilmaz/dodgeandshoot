import { state } from '../core/state.js';
import { stat } from '../core/stats.js';
import { UPGRADES, stepAt } from '../data/upgrades.js';
import { WEAPONS } from '../data/weapons.js';
import { CAPS } from '../data/balance.js';
import { LABELS, DESCS, fmtStat, fmtMod } from '../core/labels.js';
import {
  buy as buyUp,
  costOf,
  levelOf,
  isMax,
  weaponUpgrades,
} from '../systems/player/upgrades.js';
import { petNodes } from '../systems/player/pets.js';
import { sfx } from '../core/audio.js';
import { showOverlay, hideOverlay, btn } from './overlay.js';
import { helpBtn } from './tutorial.js';
import { renderTree } from './tree.js';
import { previewParts, statGlyph } from './icons.js';
import { powerRating, fmtPower } from '../systems/meta/progress.js';
// Yükseltmeler ekranı (ağaç). Tooltip: ne artıyor, şu anki -> sonraki değer, örnek hasar, maliyet.
const owner = (u) =>
  u.pet
    ? state.pets.find((x) => x.petId === u.pet) || state.player
    : state.player;
const nowNext = (u) => {
  const o = owner(u),
    tags = u.tag ? [u.tag] : [],
    cur = stat(o, u.stat, tags),
    st = stepAt(u, levelOf(u.id)),
    raw = u.op === 'add' ? cur + st : cur * st,
    cap = CAPS[u.stat];
  return [cur, cap !== undefined ? Math.min(cap, raw) : raw, st];
};
function example(u) {
  // saldırı gücü/büyü gücü/hasar çarpanı: silah vuruşunun hasarı kaçtan kaça çıkar
  if (!state.weapon || u.pet) return '';
  const p = state.player,
    w = WEAPONS[state.weapon].ability,
    f = w.effects[0],
    type = w.dmgType === 'magic' ? 'ap' : 'ad';
  if (u.stat === 'ad' || u.stat === 'ap') {
    if (u.stat !== type)
      return (
        '<div class="dim">' +
        w.name +
        ' ' +
        (type === 'ad' ? 'Saldırı Gücü' : 'Büyü Gücü') +
        ' ile güçlenir; bu nitelik silahını değil diğer yeteneklerini etkiler.</div>'
      );
  } else if (u.stat !== 'damage') return '';
  const [cur, nxt] = nowNext(u),
    base = stat(p, type),
    dm = stat(p, 'damage', w.tags),
    r = f.ratio ?? 1;
  const d0 = Math.round((f.damage + base * r) * dm),
    d1 =
      u.stat === 'damage'
        ? Math.round((((f.damage + base * r) * dm) / (cur || 1)) * nxt)
        : Math.round((f.damage + nxt * r) * dm);
  return (
    '<div>' + w.name + ' vuruşu: <b>' + d0 + ' → ' + d1 + '</b> hasar</div>'
  );
}
const tip = (n) => {
  const L = levelOf(n.id),
    [cur, nxt, st] = nowNext(n),
    step = fmtMod({ stat: n.stat, op: n.op, value: st });
  return (
    '<b>' +
    n.name +
    '</b> <small>Seviye ' +
    L +
    (n.max ? '/' + n.max : '') +
    '</small><div class="dim">' +
    (DESCS[n.stat] || '') +
    '</div>' +
    (isMax(n)
      ? '<div><b>MAKSİMUM seviye</b></div>'
      : (CAPS[n.stat] !== undefined && cur >= CAPS[n.stat] - 1e-9
          ? '<div style="color:#ff8a5a"><b>⚠ Sınırda</b> (en fazla ' + fmtStat(n.stat, CAPS[n.stat]) + '): bu yükseltme şu an işe yaramaz</div>'
          : '') +
        '<div>Sonraki seviye: <b>' +
        step +
        '</b><br>' +
        LABELS[n.stat] +
        ': <b>' +
        fmtStat(n.stat, cur) +
        ' → ' +
        fmtStat(n.stat, nxt) +
        '</b></div>' +
        example(n) +
        (n.pet
          ? ''
          : previewParts({
              mods: [{ stat: n.stat, op: n.op, value: st, tag: n.tag }],
            })) +
        '<div class="dim">Maliyet: ' +
        costOf(n) +
        ' altın</div>') +
    (n.tag
      ? '<div class="dim">Sadece ' +
        (WEAPONS[state.weapon] ? WEAPONS[state.weapon].name : n.tag) +
        ' için geçerli</div>'
      : '') +
    '<div class="dim">Her seviyede kazanç artar (+%8).</div>'
  );
};
// Sekmeler: her yükseltme kök düğümüne göre bir sayfaya düşer (kök: parent zincirinin başı)
const ROOT_TAB = { ad: 'phys', ap: 'magic', hp: 'def', ms: 'util' };
const TABS = [
  ['weapon', 'Silah'],
  ['phys', 'Fiziksel'],
  ['magic', 'Büyü'],
  ['def', 'Savunma'],
  ['util', 'Yardımcı'],
  ['pet', 'Yoldaşlar'],
];
let curTab = 'weapon';
function tabOf(n, by, weaponIds) {
  if (n.pet) return 'pet';
  if (weaponIds.has(n.id)) return 'weapon';
  let r = n;
  while (r.parent && by[r.parent]) r = by[r.parent];
  return ROOT_TAB[r.id] || 'util';
}

export function openShop() {
  state.remindT = 40; // hatırlatma sayacı sıfırlanır
  const lay = document.createElement('div'),
    el = document.createElement('div'),
    det = document.createElement('aside'),
    wUps = weaponUpgrades(),
    all = wUps.concat(UPGRADES, petNodes()),
    by = Object.fromEntries(all.map((n) => [n.id, n])),
    wIds = new Set(wUps.map((n) => n.id)),
    groups = {};
  for (const n of all) (groups[tabOf(n, by, wIds)] ??= []).push(n);
  const tabs = document.createElement('div');
  tabs.className = 'wtabs shoptabs';
  if (!groups[curTab]) curTab = TABS.find(([k]) => groups[k])[0];
  lay.className = 'shoplay';
  el.className = 'treewrap';
  det.className = 'tdetail';
  det.innerHTML =
    '<h4>DETAY</h4><div class="dim">' +
    (document.body.classList.contains('touch')
      ? 'Bir yeteneğe dokun: ne kazandıracağını önce → sonra olarak gör. "Satın al" ile al.'
      : 'Bir yeteneğin üstüne gel: ne kazandıracağını önce → sonra olarak gör. Tıklayarak satın al.') +
    '</div>';
  lay.append(el, det);
  const draw = () => {
    const os = document.getElementById('ovs');
    os.style.display = 'block';
    os.innerHTML =
      '🪙 <b>' +
      state.coins +
      '</b> altın · ⚡ Güç <b>' +
      fmtPower(powerRating()) +
      '</b>';
    // sekme başlıkları: alınabilir yükseltme varsa nokta
    tabs.replaceChildren(
      ...TABS.filter(([k]) => groups[k]).map(([k, name]) => {
        const t = document.createElement('button'),
          canBuy = groups[k].some((n) => !isMax(n) && state.coins >= costOf(n) && (!n.parent || levelOf(n.parent) > 0));
        t.className = (k === curTab ? 'on' : '') + (canBuy ? ' dot' : '');
        t.innerHTML = name + (canBuy ? ' <i>●</i>' : '');
        t.onclick = () => {
          curTab = k;
          el.scrollLeft = el.scrollTop = 0;
          sfx('click');
          draw();
        };
        return t;
      }),
    );
    renderTree(el, groups[curTab], {
      compact: true,
      icon: (n) => statGlyph(n.stat),
      level: (n) => levelOf(n.id),
      can: (n) => !isMax(n) && state.coins >= costOf(n),
      detail: det,
      max: (n) => n.max || 0,
      cost: (n) => '🪙 ' + costOf(n),
      sub: (n) =>
        'Sv ' +
        levelOf(n.id) +
        (n.max ? '/' + n.max : '') +
        ' · ' +
        (isMax(n)
          ? 'MAKS.'
          : fmtMod({
              stat: n.stat,
              op: n.op,
              value: stepAt(n, levelOf(n.id)),
            })),
      tip: (n) => '<h4>' + n.name.toUpperCase() + '</h4>' + tip(n),
      buy: (n) => {
        if (buyUp(n)) sfx('click');
      },
      rerender: draw,
    });
  };
  const ctl = document.createElement('div');
  ctl.className = 'c2-ctl';
  ctl.append(btn('✕ Kapat <kbd>B</kbd>', hideOverlay), helpBtn('shop', 'tutq inl'));
  showOverlay('YÜKSELTMELER', [tabs, lay, ctl], 'shop', '');
  draw();
}
