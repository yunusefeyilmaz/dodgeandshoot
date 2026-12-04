import { RARITIES } from '../core/rarity.js';
import { LABELS, fmtMod } from '../core/labels.js';
const tip = document.getElementById('tip');
let fn = null,
  mx = 0,
  my = 0;
function place() {
  tip.style.left =
    Math.max(4, Math.min(mx + 14, innerWidth - tip.offsetWidth - 8)) + 'px';
  tip.style.top =
    Math.max(4, Math.min(my + 14, innerHeight - tip.offsetHeight - 8)) + 'px';
}
addEventListener('mousemove', (e) => {
  mx = e.clientX;
  my = e.clientY;
  if (fn) place();
});
// Dokunmatik: fare ayrılmadığı için (mouseleave yok) ipucu ekranda takılı kalıyordu. Her yeni dokunuşta kapanır;
// dokunulan öğe hemen ardından gelen taklit mouseenter ile kendi ipucunu yeniden açar. Konum: dokunulan nokta.
addEventListener(
  'pointerdown',
  (e) => {
    if (e.pointerType === 'mouse') return;
    mx = e.clientX;
    my = e.clientY;
    if (fn) setTip(null);
  },
  true,
);
export const tipOn = (el, f) => {
  el.onmouseenter = () => setTip(f);
  el.onmouseleave = () => setTip(null);
};
export function setTip(f) {
  fn = f;
  refreshTip();
}
export function refreshTip() {
  if (!fn) {
    tip.style.display = 'none';
    return;
  }
  const html = fn();
  if (!html) {
    tip.style.display = 'none'; // içerik yoksa boş kutu açma
    return;
  }
  tip.innerHTML = html;
  tip.style.display = 'block';
  place();
}

// Modifier etiketi (yalnızca bu tür vuruşlarda geçerli): İngilizce tag yerine Türkçe ad
const TAG_NAMES = {
  Weapon: 'yalnızca silah',
  Sword: 'yalnızca kılıç',
  Bow: 'yalnızca yay',
  Staff: 'yalnızca asa',
  Projectile: 'yalnızca mermiler',
  Area: 'yalnızca alan hasarı',
  Fire: 'yalnızca ateş',
  Ice: 'yalnızca buz',
  Orbit: 'yalnızca dönen silahlar',
  Scythe: 'yalnızca tırpanlar',
};
// kart çiplerinde kısa ad (· Silah)
const TAG_SHORT = {
  Weapon: 'Silah',
  Sword: 'Kılıç',
  Bow: 'Yay',
  Staff: 'Asa',
  Projectile: 'Mermi',
  Area: 'Alan',
  Fire: 'Ateş',
  Ice: 'Buz',
  Pet: 'Yoldaş',
  Orbit: 'Yörünge',
  Scythe: 'Tırpan',
};
export const tagShort = (t) => TAG_SHORT[t] || (t.startsWith('ab_') ? 'Yetenek' : t);
const tagName = (t) =>
  TAG_NAMES[t] || (t.startsWith('ab_') ? 'yalnızca bu yetenek' : t);

// Dinamik (getter'lı) modifier'lar "şu an" etiketiyle gösterilir: öldürmeye bağlı kazanç anlık görünür
export const partLines = (part) =>
  (part.mods || [])
    .map((m) => {
      const dyn = !!Object.getOwnPropertyDescriptor(m, 'value')?.get;
      return (
        '<div>' +
        fmtMod(m) +
        ' ' +
        (LABELS[m.stat] || m.stat) +
        (m.tag ? ' (' + tagName(m.tag) + ')' : '') +
        (dyn ? ' <small style="color:#e0b040">(şu an)</small>' : '') +
        '</div>'
      );
    })
    .join('');
export function itemTip(inst) {
  const r = RARITIES[inst.def.rarity];
  return (
    '<b style="color:' +
    r.col +
    '">' +
    inst.def.name +
    '</b> <small>' +
    r.name +
    '</small>' +
    partLines(inst.part) +
    (inst.def.desc ? '<div class="dim">' + inst.def.desc + '</div>' : '') +
    (inst.def.tracks
      ? '<div>Aldıktan sonraki öldürme: <b>' + inst.kills + '</b></div>'
      : '') +
    (inst.def.relic ? '' : '<div class="dim">Satış: ' + r.sell + ' altın</div>')
  );
}
