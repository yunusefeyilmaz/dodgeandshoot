import { state } from '../../core/state.js';
import { sfx } from '../../core/audio.js';
import { stat } from '../../core/stats.js';
import { RARITIES } from '../../core/rarity.js';
import { CLASSES } from '../../data/classes.js';
import { PETS } from '../../data/pets.js';
import { partLines } from '../tooltip.js';
import { syncIcons, glyphOf, abDesc, abTip, CLASS_GLYPH } from '../icons.js';
import { $ } from './dom.js';
import { abProgress, droppable, dropSkill } from '../../systems/player/abProgress.js';
import { confirmBox } from '../overlay.js';
import { toast } from '../../core/state.js';
import { statusItems, dashItem, bossEffectItems } from './status.js';

// buff / debuff barı (HP'nin altı)
export function updateBuffBar(p) {
  syncIcons($('buffs'), [
    ...p.buffs.map((b) => ({
      id: 'b_' + b.id,
      glyph: b.glyph,
      col: '#6fd36f',
      frac: b.t / b.max,
      text: Math.ceil(b.t),
      tip: () =>
        '<b style="color:#6fd36f">' +
        b.name +
        '</b><div class="dim">' +
        b.desc +
        '</div><div>' +
        Math.max(0, b.t).toFixed(1) +
        ' sn kaldı</div>',
    })),
    ...statusItems(p),
    ...bossEffectItems(p),
    ...(state.curse && state.curse.waves > 0
      ? [
          {
            id: 'curse',
            glyph: '😈',
            col: '#e05a5a',
            frac: 0,
            text: state.curse.waves,
            tip: () =>
              '<b style="color:#e05a5a">Lanet</b><div class="dim">Düşman canı +%25. ' +
              state.curse.waves +
              ' tur kaldı. (Karşılığında kalıcı hasar bonusu aldın)</div>',
          },
        ]
      : []),
  ]);
}

// skill barı (ekranın alt ortası): ikon + dönen cooldown taraması
export function updateSkillBar(p) {
  syncIcons($('skills'), [
    dashItem(p),
    ...p.abilities.map((ab) => {
      const cd = Math.max(0, p.cd[ab.id] || 0),
        mx = p.cdMax[ab.id] || ab.cooldown,
        pr = abProgress(ab);
      return {
        id: ab.id,
        glyph: pr.evo ? pr.evo.icon : glyphOf(ab),
        col: pr.evo ? pr.evo.col : ab.dmgType === 'magic' ? '#6fb4ff' : '#e8e6df',
        lv: pr.evo ? '★' : pr.lv ? 'Sv' + pr.lv : '',
        evo: pr.evo && pr.evo.col,
        frac: cd / mx,
        text: cd > 0.05 ? cd.toFixed(cd < 10 ? 1 : 0) : '',
        tip: () =>
          abTip(ab, p) +
          '<div class="dim">' +
          (document.body.classList.contains('touch') ? 'Tekrar dokun: ' : 'Tıkla: ') +
          (p.off && p.off[ab.id] ? 'AÇ (şu an KAPALI)' : 'kapat') +
          '</div>',
        off: !!(p.off && p.off[ab.id]),
        toggle: true, // dokunmatik: ilk dokunuş yalnız bilgi gösterir, ikincisi kapatır/açar (icons.js)
        click: () => {
          p.off = p.off || {};
          p.off[ab.id] = !p.off[ab.id];
          sfx('click');
        },
        // kartla alınan yetenekler bırakılabilir (silah, sınıf, karakter, yoldaş yetenekleri hariç)
        drop: droppable(ab)
          ? () =>
              confirmBox(ab.name + ' bırakılsın mı?<br><small>Seviyeleri ve evrimi de gider; yuva boşalır.</small>', () => {
                if (dropSkill(p, ab)) {
                  toast(ab.name + ' bırakıldı. Yetenek yuvası boşaldı.');
                  sfx('click');
                }
              })
          : null,
      };
    }),
  ]);
}

// sol alt: sınıflar, kombolar, petler (hover'da açıklama)
export function updateClassRow(p) {
  syncIcons($('clsRow'), [
    ...state.mutators.map((mu) => ({
      id: 'm_' + mu.id,
      glyph: '🎲',
      col: '#ff8a3d',
      frac: 0,
      text: '',
      tip: () =>
        '<b style="color:#ff8a3d">Mutatör: ' +
        mu.name +
        '</b><div class="dim">' +
        mu.desc +
        '</div>' +
        (state.heat ? '<div>Zorluk ' + state.heat + '</div>' : ''),
    })),
    ...p.classes.map((id) => {
      const c = CLASSES[id];
      return {
        id: 'c_' + id,
        glyph: CLASS_GLYPH[id] || '✦',
        col: RARITIES[c.rarity].col,
        frac: 0,
        text: '',
        tip: () =>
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
      };
    }),
    ...(p.extras || []).map((x) => ({
      id: 'x_' + x.name,
      glyph: x.kind === 'synergy' ? '⚔️' : '✦',
      col: '#e0b040',
      frac: 0,
      text: '',
      tip: () =>
        '<b style="color:#e0b040">' +
        x.name +
        '</b> <small>' +
        (x.kind === 'synergy' ? 'Silah sinerjisi' : 'Kombo') +
        '</small><div class="dim">' +
        x.desc +
        '</div>',
    })),
  ]);
}

export function updatePetRow() {
  syncIcons(
    $('petRow'),
    state.pets.map((pt) => {
      const d = PETS[pt.petId],
        a0 = pt.abilities[0],
        cd = Math.max(0, pt.cd[a0.id] || 0),
        mx = pt.cdMax[a0.id] || a0.cooldown;
      return {
        id: 'p_' + pt.petId,
        glyph: d.icon,
        col: d.col,
        frac: cd / mx,
        text: cd > 0.05 ? cd.toFixed(0) : '',
        tip: () =>
          '<b style="color:' +
          d.col +
          '">' +
          d.name +
          '</b> <small>' +
          RARITIES[d.rarity].name +
          '</small><div class="dim">' +
          d.desc +
          '</div>' +
          pt.abilities
            .map(
              (a) =>
                '<div>' +
                glyphOf(a) +
                ' ' +
                a.name +
                ' · ' +
                a.cooldown +
                ' sn<br><small>' +
                abDesc(a, pt) +
                '</small></div>',
            )
            .join(''),
      };
    }),
  );
}
