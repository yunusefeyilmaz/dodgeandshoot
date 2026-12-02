import { state } from '../../core/state.js';
import { RARITIES } from '../../core/rarity.js';
import { CLASSES } from '../../data/classes.js';
import { PETS } from '../../data/pets.js';
import { sellItem } from '../../systems/player/inventory.js';
import { releaseClass } from '../../systems/player/classes.js';
import { removePet } from '../../systems/player/pets.js';
import { btn, confirmBox } from '../overlay.js';
import { setTip, itemTip, partLines } from '../tooltip.js';
import { glyphOf, CLASS_GLYPH } from '../icons.js';
import { $ } from './dom.js';
import { hudState } from './hudState.js';
import { itemIconHtml } from '../pixelIcons.js';

export function buildInv() {
  const g = $('invGrid');
  g.innerHTML = '';
  state.inventory.forEach((inst, i) => {
    const d = document.createElement('div');
    d.className = 'slot' + (i === hudState.sel ? ' sel' : '');
    if (inst) {
      const r = RARITIES[inst.def.rarity];
      d.style.borderColor = r.col;
      d.style.color = r.col;
      d.innerHTML = itemIconHtml(inst.def); // ad ipucunda (itemTip)
      d.classList.add('has');
      d.onmouseenter = () => setTip(() => itemTip(inst));
      d.onmouseleave = () => setTip(null);
      d.onclick = () => {
        hudState.sel = i;
        hudState.invSig = '';
      };
    }
    g.appendChild(d);
  });
  // özel eşya yuvası: envanterden ayrı, satılamaz
  const rr = $('relicRow'),
    ri = state.relic;
  rr.innerHTML = '<small>Özel eşya</small>';
  const rs = document.createElement('div');
  rs.className = 'slot relic' + (ri ? ' has' : '');
  if (ri) {
    rs.innerHTML = '<span class="rgl">⚔</span>';
    rs.onmouseenter = () => setTip(() => itemTip(ri) + '<div class="dim">Özel eşya · satılamaz</div>');
  } else rs.onmouseenter = () => setTip(() => 'Bazı bosslar yenilince özel eşya bırakır. Görevle alınır, satılamaz.');
  rs.onmouseleave = () => setTip(null);
  rr.appendChild(rs);
  if (ri) rr.insertAdjacentHTML('beforeend', '<b class="rnm">' + ri.def.name + '</b>');
  const s = $('invSel'),
    inst = state.inventory[hudState.sel];
  s.innerHTML = '';
  if (inst)
    s.appendChild(
      btn(
        'Sat: ' +
          inst.def.name +
          ' (+' +
          RARITIES[inst.def.rarity].sell +
          ' altın)',
        () => {
          sellItem(hudState.sel);
          hudState.sel = -1;
          setTip(null);
          hudState.invSig = '';
        },
      ),
    );
}
function slotEl(on, glyph, label, col, click, tip) {
  const d = document.createElement('div');
  d.className = 'cslot' + (on ? ' on' : '');
  if (on) {
    d.style.borderColor = col;
    d.style.color = col;
    d.innerHTML = '<span class="gl">' + glyph + '</span>' + label;
    d.onclick = click;
    d.onmouseenter = () => setTip(tip);
    d.onmouseleave = () => setTip(null);
  } else d.textContent = 'Boş yuva';
  return d;
}
export function buildCls() {
  // sınıf slotları (envanter gibi), kombolar, bırakma
  const p = state.player,
    g = $('clsGrid');
  g.innerHTML = '';
  for (let i = 0; i < state.classSlots; i++) {
    const id = p.classes[i],
      c = id && CLASSES[id];
    g.appendChild(
      slotEl(
        !!c,
        CLASS_GLYPH[id],
        c && c.name,
        c && RARITIES[c.rarity].col,
        () => {
          hudState.clsSel = id;
          hudState.clsSig = '';
        },
        () =>
          c &&
          '<b style="color:' +
            RARITIES[c.rarity].col +
            '">' +
            c.name +
            '</b> <small>' +
            RARITIES[c.rarity].name +
            '</small><div class="dim">' +
            c.desc +
            '</div>' +
            partLines(c.part),
      ),
    );
    if (id === hudState.clsSel) g.lastChild.classList.add('sel');
  }
  const s = $('clsSel');
  s.innerHTML = '';
  if (hudState.clsSel && CLASSES[hudState.clsSel] && p.classes.includes(hudState.clsSel))
    s.appendChild(
      btn('Bırak: ' + CLASSES[hudState.clsSel].name, () =>
        confirmBox(
          CLASSES[hudState.clsSel].name +
            " bırakılsın mı? Bonusları ve komboları kalkar, yuva boşalır.",
          () => {
            releaseClass(hudState.clsSel);
            hudState.clsSel = null;
            hudState.clsSig = '';
          },
        ),
      ),
    );
  $('clsCombos').innerHTML =
    (p.extras || [])
      .map(
        (x) =>
          '<div><b style="color:#e0b040">' +
          (x.kind === 'synergy' ? '⚔ ' : '✦ ') +
          x.name +
          '</b><small>' +
          x.desc +
          '</small></div>',
      )
      .join('') ||
    '<small style="color:#9aa3b5">Henüz kombo yok. İki sınıf birleşince kombo oluşur.</small>';
}
export function buildPet() {
  const g = $('petGrid');
  g.innerHTML = '';
  for (let i = 0; i < state.petSlots; i++) {
    const pt = state.pets[i],
      d = pt && PETS[pt.petId];
    g.appendChild(
      slotEl(
        !!pt,
        d && d.icon,
        d && d.name,
        d && RARITIES[d.rarity].col,
        () => {
          hudState.petSel = pt;
          hudState.petSig = '';
        },
        () =>
          d &&
          '<b style="color:' +
            RARITIES[d.rarity].col +
            '">' +
            d.name +
            '</b> <small>' +
            RARITIES[d.rarity].name +
            '</small><div class="dim">' +
            d.desc +
            '</div>',
      ),
    );
    if (pt && pt === hudState.petSel) g.lastChild.classList.add('sel');
  }
  const s = $('petSel');
  s.innerHTML = '';
  if (hudState.petSel && state.pets.includes(hudState.petSel)) {
    const pt = hudState.petSel,
      d = PETS[pt.petId];
    s.innerHTML =
      '<div style="margin:8px 0 4px"><b>' +
      d.name +
      '</b> · Yetenek yuvası ' +
      pt.abilities.length +
      '/' +
      state.petSkillSlots +
      '</div>' +
      pt.abilities
        .map(
          (a) =>
            '<div><small>' +
            glyphOf(a) +
            ' ' +
            a.name +
            ' · ' +
            a.cooldown +
            ' sn</small></div>',
        )
        .join('');
    s.appendChild(
      btn('Bırak: ' + d.name, () =>
        confirmBox(d.name + ' bırakılsın mı?', () => {
          removePet(pt);
          hudState.petSel = null;
          hudState.petSig = '';
        }),
      ),
    );
  }
}
