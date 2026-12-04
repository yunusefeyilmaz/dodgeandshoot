import { state } from '../core/state.js';
import { stat } from '../core/stats.js';
import { RARITIES } from '../core/rarity.js';
import { CARDS } from '../data/cards.js';
import { PETS } from '../data/pets.js';
import { ABILITIES } from '../data/abilities.js';
import { setTip, partLines } from './tooltip.js';
import { LABELS, fmtStat, fmtMod } from '../core/labels.js';
import { BASE } from '../core/entity.js';
import { CLASSES } from '../data/classes.js';
import { abProgress } from '../systems/player/abProgress.js';
// LoL tarzı küçük kare ikonlar: glyph + renkli çerçeve + dönen cooldown/süre taraması + sayı. Elemanlar anahtarla korunur (hover bozulmaz).
// Dokunmatik "iki dokunuş": toggle'lı ikonda (yetenek kapat/aç) ilk dokunuş yalnız ipucunu gösterir, aynı ikona
// ikinci dokunuş işi yapar. Başka bir yere dokununca hazırlık sıfırlanır.
let armed = null;
addEventListener(
  'pointerdown',
  (e) => {
    if (armed && !armed.contains(e.target)) armed = null;
  },
  true,
);
export function syncIcons(box, items) {
  box._m = box._m || new Map();
  const seen = new Set();
  for (const it of items) {
    seen.add(it.id);
    let d = box._m.get(it.id);
    if (!d) {
      d = document.createElement('div');
      d.className = 'ico';
      d.innerHTML = '<span class="g"></span><em class="lv"></em><i></i><b></b>';
      d.onmouseenter = () => setTip(() => d._tip());
      d.onmouseleave = () => setTip(null);
      box.appendChild(d);
      box._m.set(it.id, d);
    }
    if (d._g !== it.glyph) {
      // evrimle simge değişebilir
      d._g = it.glyph;
      d.firstChild.textContent = it.glyph;
    }
    const lv = it.lv || '';
    if (d._lv !== lv) {
      d._lv = lv;
      d.children[1].textContent = lv;
    }
    d.classList.toggle('evo', !!it.evo);
    if (it.evo) d.style.setProperty('--evo', it.evo);
    if (it.click)
      d.onclick = it.toggle
        ? () => {
            if (document.body.classList.contains('touch') && armed !== d) {
              armed = d;
              setTip(() => d._tip());
              return;
            }
            it.click();
            if (armed === d) setTip(() => d._tip()); // yeni durumu (AÇIK/KAPALI) göster
          }
        : it.click;
    if (it.drop && !d._x) {
      // bırakma tuşu (sağ üst ✕)
      d._x = document.createElement('u');
      d._x.className = 'drop';
      d._x.textContent = '✕';
      d._x.title = 'Yeteneği bırak';
      d.appendChild(d._x);
    }
    if (d._x) {
      d._x.style.display = it.drop ? '' : 'none';
      d._x.onclick = (ev) => {
        ev.stopPropagation();
        it.drop && it.drop();
      };
    }
    d.classList.toggle('off', !!it.off);
    d._tip = it.tip;
    d.style.borderColor = it.col;
    d.style.setProperty('--f', Math.max(0, Math.min(1, it.frac || 0)));
    d.children[3].textContent = it.text || '';
  }
  for (const [id, d] of box._m)
    if (!seen.has(id)) {
      d.remove();
      box._m.delete(id);
    }
}
const GL = {
  Sword: '⚔️',
  Bow: '🏹',
  Staff: '🪄',
  Bomb: '💣',
  Fire: '🔥',
  Ice: '❄️',
  Poison: '☠️',
  Lightning: '⚡',
  Earth: '🪨',
  Dark: '🌑',
  Blood: '🩸',
  Wind: '🌪️',
  Dash: '💨',
  Beam: '🔆',
  Pet: '🐾',
};
// Etiketi GL'de olmayan (ya da kendine özgü simge isteyen) yetenekler: id → simge
const AB_GLYPH = {
  blades: '🌀',
  arrow: '🏹',
  blast: '💥',
  mend: '❤️',
  rainS: '✨',
  rain: '☄️',
  crescent: '🌙',
  summonbomb: '💣',
  slowfield: '⏱️',
  fuse: '🧨',
  fuseBig: '🧨',
  knives: '🔪',
  bloom: '🌸',
  summon: '💀',
  flurry: '👊',
  shuriken: '✴️',
  summonclone: '👥',
  warAura: '💢',
  petalStorm: '🌺',
  bladeRing: '⭕',
  voidLance: '⚡',
  arcaneRain: '⬛',
  spiritOrbs: '🔵',
  starCore: '🌑',
  cleavefan: '🪭',
};
export const glyphOf = (ab) => {
  if (ab.icon) return ab.icon;
  if (AB_GLYPH[ab.id]) return AB_GLYPH[ab.id];
  for (const t of ab.tags) if (GL[t]) return GL[t];
  return '✦';
};
export const statGlyph = (s) => SG[s] || '✦';
export const nodeGlyph = (n) =>
  n.part && n.part.orbit
    ? '🔮'
    : statGlyph(n.mods && n.mods[0] && n.mods[0].stat); // mods boş olan düğümler (örn. orbit) için güvenli
export const CLASS_GLYPH = {
  assassin: '🗡️',
  vampire: '🦇',
  tank: '🛡️',
  spellthief: '🔮',
  gambler: '🎲',
  berserker: '🪓',
  archmage: '🧙',
};
const SG = {
  poison: '☠️',
  chain: '⚡',
  slow: '🐌',
  voidShred: '🌑',
  blast: '💥',
  blastCount: '💥',
  blastPower: '💥',
  blastRadius: '💥',
  ad: '⚔️',
  ap: '🔮',
  maxHp: '❤️',
  regen: '❤️',
  armor: '🛡️',
  mr: '🛡️',
  speed: '👟',
  critChance: '🎯',
  critDmg: '🎯',
  crescent: '🌙',
  surge: '⚡',
  volley: '🏹',
  ricochet: '↩️',
  focus: '🎯',
  homing: '🧲',
  projSpeed: '💨',
  pull: '🌀',
  refreshDash: '🔁',
  killNova: '💥',
  rageGain: '🔥',
  rageDur: '🔥',
  stillBonus: '🎯',
  shadowDmg: '🌑',
  arcanaEvery: '🔮',
  soulEvery: '💀',
  soldierMax: '💀',
  soldierLife: '💀',
  luck: '🍀',
  haste: '⏱️',
  damage: '💢',
  lifesteal: '🩸',
  omnivamp: '🩸',
  pierce: '➶',
  multishot: '➶',
  area: '⭕',
  knockback: '👊',
  effPower: '✨',
  resPen: '✨',
};
// Kendi piksel ikonu olan statlar: özel kullanım alanı karakterleri (tools/make-icons.py STATS ile aynı)
Object.assign(SG, {
  attackSpeed: '',
  critDmg: '',
  armorPen: '',
  lethality: '',
  magicPen: '',
  magicFlat: '',
  omnivamp: '',
  mr: '',
  regen: '',
  backstab: '',
  multishot: '',
  resPen: '',
  blastRadius: '',
  blastCount: '',
  blastPower: '💣',
  dashCharges: '',
  dashCdMul: '',
  dashBlast: '',
  dashTrail: '',
  dashIframe: '',
  homing: '',
  rageDur: '',
  focus: '',
  stillBonus: '',
  soldierLife: '',
  soldierMax: '',
  speed: '',
  magnet: '🧲',
  orbitCount: '',
  orbitSpeed: '🔄',
});
export function cardGlyph(c) {
  if (!c) return '🃏';
  if (c.kind === 'Pet') {
    const p = Object.values(PETS).find((x) => x.name === c.name);
    return p ? p.icon : '🐾';
  }
  if (c.part && c.part.ability) return glyphOf(c.part.ability);
  if (c.part && c.part.orbit) return '🌀';
  const mod = c.part && c.part.mods && c.part.mods[0];
  const ab =
    (mod && /^ab_/.test(mod.stat) && ABILITIES[mod.stat.slice(3)]) ||
    (mod && /^ab_/.test(mod.tag || '') && ABILITIES[mod.tag.slice(3)]); // seviye/evrim kartı: etiketlediği yetenek
  if (ab) return glyphOf(ab); // yetenek yükseltmesi: yeteneğin kendi simgesi
  return (mod && SG[mod.stat]) || '🃏';
}

// Skill açıklaması: GERÇEK değerler (AD/AP, hasar çarpanı, alan, ek mermi dahil)
const bonus = (o, ab, n) => (o ? Math.round(stat(o, n, ab.tags)) : 0);
export function abDesc(ab, o) {
  const dmg = (f) =>
    Math.round(
      (f.damage +
        (o
          ? stat(o, ab.dmgType === 'magic' ? 'ap' : 'ad') * (f.ratio ?? 1)
          : 0)) *
        (o ? stat(o, 'damage', ab.tags) * (o.pw || 1) : 1),
    );
  const area = o ? stat(o, 'area', ab.tags) : 1,
    T = (f) => ' (taban ' + f.damage + ')';
  const FX = {
    Projectile: (f) =>
      'Mermi ×' +
      ((f.count || 1) + bonus(o, ab, 'multishot')) +
      ': <b>' +
      dmg(f) +
      '</b> hasar' +
      T(f) +
      ((f.pierce || 0) + bonus(o, ab, 'pierce')
        ? ', ' + ((f.pierce || 0) + bonus(o, ab, 'pierce')) + ' delme'
        : ''),
    Nova: (f) =>
      'Çevresine alan hasarı: <b>' +
      dmg(f) +
      '</b>' +
      T(f) +
      ' · yarıçap ' +
      Math.round(f.radius * area),
    Rain: (f) =>
      f.count +
      bonus(o, ab, 'multishot') +
      ' rastgele alana: <b>' +
      dmg(f) +
      '</b> hasar' +
      T(f) +
      ' · yarıçap ' +
      Math.round(f.radius * area),
    Dash: (f) =>
      'Atılış' +
      (f.stun ? ' + sersemletme' : '') +
      ': <b>' +
      dmg(f) +
      '</b> hasar',
    Buff: (f) => 'Güçlendirme: ' + f.name + ' (' + f.desc + ')',
    Beam: (f) => 'Delici ışın: <b>' + dmg(f) + '</b> hasar',
    Gust: () => 'Rüzgarla iter',
    Tornado: () => 'Kovalayan hortumlar',
    Summon: (f) => f.count + ' düşman çağırır',
    HealAllies: () => 'Yakın müttefikleri iyileştirir',
    Blink: (f) => 'Işınlanıp alan hasarı: ' + dmg(f),
    Slowfield: () => 'Yavaşlatan alanlar',
    Fuse: (f) => 'Fitil yakıp patlar: ' + dmg(f),
  };
  return (
    ab.effects.map((f) => (FX[f.type] || (() => f.type))(f)).join('<br>') +
    Object.entries(
      ab.effects.reduce((a, f) => ({ ...a, ...(f.proc || {}) }), {}),
    )
      .map(
        ([k, v]) =>
          '<br><small>+%' + Math.round(v * 100) + ' ' + (LABELS[k] || k) + ' şansı</small>',
      )
      .join('')
  );
}
// Skill ipucu: etkin bekleme süresi, gerçek hasar, toplam hasar ve öldürme
// Skillin sayısal özeti: [etiket, değer]. Kart/yükseltme önizlemesi için önce/sonra karşılaştırılır
export const abCooldown = (ab, o) =>
  Math.max(
    ab.tags.includes('Weapon') ? 0.16 : 0.3,
    (ab.cooldown * 100) /
      (100 + stat(o, 'haste', ab.tags)) /
      Math.min(
        3,
        ab.tags.includes('Weapon') ? stat(o, 'attackSpeed', ab.tags) : 1,
      ),
  );
export function abNums(ab, o) {
  const out = [],
    dmgOf = (f) =>
      Math.round(
        (f.damage +
          stat(o, ab.dmgType === 'magic' ? 'ap' : 'ad') * (f.ratio ?? 1)) *
          stat(o, 'damage', ab.tags) *
          (o.pw || 1),
      ),
    area = stat(o, 'area', ab.tags);
  ab.effects.forEach((f, i) => {
    const k = ab.effects.length > 1 ? ' ' + (i + 1) : '';
    if (f.type === 'Projectile')
      out.push(
        ['Mermi adedi' + k, (f.count || 1) + bonus(o, ab, 'multishot')],
        ['Hasar' + k, dmgOf(f)],
        ['Delme' + k, (f.pierce || 0) + bonus(o, ab, 'pierce')],
        ['Mermi hızı' + k, Math.round(f.speed * stat(o, 'projSpeed', ab.tags))],
      );
    else if (f.type === 'Nova')
      out.push(
        ['Hasar' + k, dmgOf(f)],
        ['Yarıçap' + k, Math.round(f.radius * area)],
      );
    else if (f.type === 'Rain')
      out.push(
        ['Vuruş sayısı' + k, f.count + bonus(o, ab, 'multishot')],
        ['Hasar' + k, dmgOf(f)],
        ['Yarıçap' + k, Math.round(f.radius * area)],
      );
    else if (f.damage) out.push(['Hasar' + k, dmgOf(f)]);
  });
  out.push(
    ['Bekleme (sn)', +abCooldown(ab, o).toFixed(2)],
    ['Menzil', Math.round((ab.range || 340) * area)],
  );
  return out;
}
// Bir parça (kart/yükseltme) alınırsa sahip olunan skillerde ne değişir: "Mermi adedi 1 → 2"
export function previewParts(part, o = state.player) {
  if (!part || !part.mods || !o) return '';
  const o2 = { ...o, parts: [...o.parts, part] };
  let h = '';
  for (const ab of o.abilities) {
    if (o.off && o.off[ab.id]) continue;
    const a = abNums(ab, o),
      b = abNums(ab, o2),
      ch = a
        .map((x, i) =>
          b[i][1] !== x[1]
            ? x[0] +
              ' <b>' +
              x[1] +
              '</b> → <b style="color:#8be28b">' +
              b[i][1] +
              '</b>'
            : '',
        )
        .filter(Boolean);
    if (ch.length)
      h +=
        '<div style="margin-top:3px"><small>' +
        ab.name +
        '</small><br>' +
        ch.join(' · ') +
        '</div>';
  }
  return h
    ? '<div class="dim" style="margin-top:5px">Etkisi (şu an → sonra):</div>' +
        h
    : '';
}
export function abTip(ab, o) {
  const s = state.abStats[ab.id] || { dmg: 0, kills: 0 },
    as = ab.tags.includes('Weapon') ? stat(o, 'attackSpeed', ab.tags) : 1;
  return (
    '<b>' +
    ab.name +
    '</b> <small>' +
    (ab.dmgType === 'magic' ? 'Büyü' : 'Fiziksel') +
    '</small><div>Bekleme: <b>' +
    Math.max(
      ab.tags.includes('Weapon') ? 0.16 : 0.3,
      (ab.cooldown * 100) / (100 + stat(o, 'haste', ab.tags)) / Math.min(3, as),
    ).toFixed(2) +
    ' sn</b></div><div class="dim">' +
    abDesc(ab, o) +
    '</div>' +
    abProgressHtml(ab) +
    abStatsHtml(ab, o) +
    '<div style="margin-top:4px">Toplam hasar: <b>' +
    Math.round(s.dmg).toLocaleString('tr') +
    '</b> · Öldürme: <b>' +
    s.kills +
    '</b></div>'
  );
}
function abProgressHtml(ab) {
  if (!state.picked) return '';
  const pr = abProgress(ab);
  return (
    (pr.lv ? '<div style="color:#ffe27a">Seviye <b>' + pr.lv + '</b> / 5</div>' : '') +
    (pr.evo
      ? '<div style="margin-top:3px;color:' + pr.evo.col + '"><b>★ Evrim: ' + pr.evo.name + '</b></div><div class="dim">' + (pr.evo.desc || '') + '</div>'
      : '')
  );
}
// Yeteneğin şu anki gerçek değerleri (bu yeteneğin etiketleriyle: menü ağacı, kart, eşya hepsi dahil) +
// yalnızca bu yeteneğe/silaha özel bonusların kaynakları.
const AB_KEYS = ['damage', 'attackSpeed', 'area', 'critChance', 'critDmg', 'multishot', 'pierce', 'ricochet', 'homing',
  'armorPen', 'magicPen', 'lifesteal', 'knockback', 'crescent', 'surge', 'focus', 'chain', 'poison', 'slow', 'blast', 'fifthBlast'];
const partSrc = (pt) => {
  if (pt.src) return pt.src;
  const c = CARDS.find((x) => x.part === pt);
  if (c) return 'Kart: ' + c.name;
  const it = (state.inventory || []).find((x) => x && x.part === pt) || (state.relic && state.relic.part === pt && state.relic);
  if (it) return 'Eşya: ' + it.def.name;
  const cl = Object.values(CLASSES).find((x) => x.part === pt);
  if (cl) return 'Sınıf: ' + cl.name;
  return 'Diğer';
};
export function abStatsHtml(ab, o) {
  const rows = AB_KEYS.filter((k) => LABELS[k] && BASE[k] !== undefined)
    .map((k) => [k, stat(o, k, ab.tags)])
    .filter(([k, v]) => Math.abs(v - BASE[k]) > 1e-9)
    .map(([k, v]) => '<span style="margin-right:8px;white-space:nowrap">' + LABELS[k] + ' <b>' + fmtStat(k, v) + '</b></span>');
  const by = new Map();
  for (const pt of o.parts || [])
    for (const m of pt.mods || [])
      if (m.tag && ab.tags.includes(m.tag)) {
        const src = partSrc(pt);
        if (!by.has(src)) by.set(src, []);
        by.get(src).push(fmtMod(m) + ' ' + (LABELS[m.stat] || m.stat));
      }
  return (
    (rows.length ? '<div style="margin-top:4px"><small>ŞU ANKİ DEĞERLER</small><div>' + rows.join(' ') + '</div></div>' : '') +
    (by.size
      ? '<div style="margin-top:4px"><small>BU ' + (ab.tags.includes('Weapon') ? 'SİLAHA' : 'YETENEĞE') + ' ÖZEL BONUSLAR</small>' +
        [...by].map(([src, l]) => '<div><span style="color:#e0b040">' + src + ':</span> ' + l.join(', ') + '</div>').join('') +
        '</div>'
      : '')
  );
}
// Kart ipucu: ne yapıyor, şu anki etkisi, bu oyundaki öldürme/hasar
export function cardTip(name) {
  const c = CARDS.find((x) => x.name === name),
    cnt = state.picked.filter((x) => x === name).length;
  if (!c)
    return (
      '<b>' +
      name +
      '</b><div class="dim">Silah geliştirmesi</div><div>Bu oyunda öldürme: <b>' +
      (state.cardKills[name] || 0) +
      '</b></div>'
    );
  const r = RARITIES[c.rarity || 'common'];
  let h =
    '<b style="color:' +
    r.col +
    '">' +
    name +
    '</b> <small>' +
    r.name +
    (cnt > 1 ? ' ×' + cnt : '') +
    '</small><div class="dim">' +
    c.desc +
    '</div>';
  if (c.part && c.part.mods) h += partLines(c.part);
  const ab =
      c.part && c.part.ability
        ? c.part.ability.id
        : c.part && c.part.orbit
          ? 'orbit'
          : null,
    s = ab && state.abStats[ab];
  if (ab)
    h +=
      '<div style="margin-top:4px">Toplam hasar: <b>' +
      Math.round(s ? s.dmg : 0).toLocaleString('tr') +
      '</b> · Öldürme: <b>' +
      (s ? s.kills : 0) +
      '</b></div>';
  return (
    h +
    '<div>Sahipken öldürme: <b>' +
    (state.cardKills[name] || 0) +
    '</b></div>'
  );
}
